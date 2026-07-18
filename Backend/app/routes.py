from datetime import datetime
from typing import Any, Dict, Optional

import httpx
from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import JSONResponse
from pymongo.collection import Collection

from app.auth import create_token, get_current_user_id, get_user_by_id, get_user_collection, hash_password, verify_password
from app.config import JARVIS_API_KEY, YOUTUBE_API_KEY
from app.database import get_db
from app.gemini_service import gemini_response
from app.models import AskAssistantRequest, UserCreate, UserLogin

auth_router = APIRouter()
user_router = APIRouter()
jarvis_router = APIRouter()


def build_cookie_options() -> Dict[str, Any]:
    return {"httpOnly": True, "sameSite": "lax", "maxAge": 8 * 24 * 60 * 60 * 1000}


@auth_router.post("/signup")
async def signup(payload: UserCreate, request: Request):
    collection = get_user_collection()
    if collection.find_one({"email": payload.email.lower()}):
        raise HTTPException(status_code=400, detail="Email already exists")
    user_doc = {
        "_id": f"local_{datetime.utcnow().timestamp()}_{hash(str(payload.email))}",
        "name": payload.name,
        "email": payload.email.lower(),
        "password": hash_password(payload.password),
        "assistantName": "",
        "assistantImage": "",
        "assistantConfigured": False,
        "history": [],
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow(),
    }
    collection.insert_one(user_doc)
    token = create_token(user_doc["_id"])
    response = JSONResponse(content={"_id": user_doc["_id"], "name": user_doc["name"], "email": user_doc["email"], "assistantName": user_doc["assistantName"], "assistantImage": user_doc["assistantImage"], "history": user_doc["history"]})
    response.set_cookie("token", token, **build_cookie_options())
    return response


@auth_router.post("/login")
async def login(payload: UserLogin, request: Request):
    collection = get_user_collection()
    user_doc = collection.find_one({"email": payload.email.lower()})
    if not user_doc:
        raise HTTPException(status_code=400, detail="Email does not exist")
    if not verify_password(payload.password, user_doc["password"]):
        raise HTTPException(status_code=400, detail="Incorrect password")
    token = create_token(user_doc["_id"])
    response = JSONResponse(content={"_id": user_doc["_id"], "name": user_doc["name"], "email": user_doc["email"], "assistantName": user_doc["assistantName"], "assistantImage": user_doc["assistantImage"], "history": user_doc["history"]})
    response.set_cookie("token", token, **build_cookie_options())
    return response


@auth_router.get("/logout")
async def logout():
    response = JSONResponse(content={"message": "Logged out successfully"})
    response.delete_cookie("token")
    return response


@user_router.get("/current")
async def get_current_user(request: Request):
    user_id = get_current_user_id(request)
    user_doc = get_user_by_id(user_id)
    if not user_doc:
        raise HTTPException(status_code=400, detail="User not found")
    user_doc.pop("password", None)
    return user_doc


@user_router.post("/update-assistant-image")
async def update_assistant_image(
    request: Request,
    assistantName: str = Form(...),
    imageURL: Optional[str] = Form(None),
    assistantImage: UploadFile | None = File(None),
):
    user_id = get_current_user_id(request)
    if not assistantName or not assistantName.strip():
        raise HTTPException(status_code=400, detail="Assistant name is required")

    assistant_image = imageURL
    if assistantImage is not None and assistantImage.filename:
        assistant_image = f"/uploads/{assistantImage.filename}"

    if not assistant_image:
        raise HTTPException(status_code=400, detail="Assistant image is required")

    collection = get_user_collection()
    updated = collection.find_one_and_update(
        {"_id": user_id},
        {"$set": {"assistantName": assistantName, "assistantImage": assistant_image, "assistantConfigured": True, "updatedAt": datetime.utcnow()}},
        return_document=True,
    )
    if not updated:
        raise HTTPException(status_code=400, detail="User not found")
    updated.pop("password", None)
    return updated


@user_router.post("/asktoassistant")
async def ask_to_assistant(payload: AskAssistantRequest, request: Request):
    user_id = get_current_user_id(request)
    collection = get_user_collection()
    user_doc = collection.find_one({"_id": user_id})
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")

    history = user_doc.get("history") or []
    history.append({"command": payload.command, "date": datetime.utcnow()})
    collection.update_one({"_id": user_id}, {"$set": {"history": history, "updatedAt": datetime.utcnow()}})

    normalized_command = payload.command.lower().strip()
    if normalized_command.startswith(("open youtube", "launch youtube", "start youtube")):
        return {"type": "youtube-open", "userinput": "youtube", "response": "Opening YouTube."}

    gem_result = await gemini_response(payload.command, user_doc.get("assistantName") or "Jarvis", user_doc.get("name") or "User")
    if not gem_result:
        return {"type": "general", "userinput": payload.command, "response": "Sorry, I am having trouble connecting right now."}

    async def get_youtube_video_url(query: str) -> Optional[str]:
        if not YOUTUBE_API_KEY:
            return None
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.get("https://www.googleapis.com/youtube/v3/search", params={"part": "snippet", "q": query, "type": "video", "maxResults": 1, "key": YOUTUBE_API_KEY})
                response.raise_for_status()
                items = response.json().get("items") or []
                if not items:
                    return None
                return f"https://www.youtube.com/watch?v={items[0]['id']['videoId']}"
        except Exception:
            return None

    response_type = gem_result.get("type")
    if response_type == "get-date":
        tz = payload.timezone or "Asia/Kolkata"
        return {"type": response_type, "userinput": payload.command, "response": datetime.now().strftime("%Y-%m-%d")}
    if response_type == "get-time":
        return {"type": response_type, "userinput": payload.command, "response": datetime.now().strftime("%I:%M %p")}
    if response_type == "get-day":
        return {"type": response_type, "userinput": payload.command, "response": datetime.now().strftime("%A")}
    if response_type == "get-month":
        return {"type": response_type, "userinput": payload.command, "response": datetime.now().strftime("%B")}
    if response_type == "youtube-play":
        userinput = gem_result.get("userinput") or payload.command
        play_url = await get_youtube_video_url(userinput)
        return {"type": response_type, "userinput": userinput, "response": gem_result.get("response"), "playUrl": play_url}

    return {"type": response_type or "general", "userinput": gem_result.get("userinput") or payload.command, "response": gem_result.get("response")}


@jarvis_router.post("/")
async def run_jarvis_command(payload: Dict[str, Any], request: Request):
    if JARVIS_API_KEY:
        provided = request.headers.get("x-jarvis-key") or request.headers.get("authorization")
        if not provided or provided != JARVIS_API_KEY:
            raise HTTPException(status_code=401, detail="unauthorized")
    command = payload.get("command")
    if not command:
        raise HTTPException(status_code=400, detail="command is required")
    return {"output": f"Python backend received: {command}"}



