from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import CLIENT_URL, HOST, PORT
from app.routes import auth_router, user_router, jarvis_router

app = FastAPI(title="VirtualAssistant API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[CLIENT_URL, "https://virtualassistant-3674.onrender.com"],
    allow_origin_regex=r"^http://(localhost|127\.0\.0\.1):\d+$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api/auth")
app.include_router(user_router, prefix="/api/user")
app.include_router(jarvis_router, prefix="/api/jarvis")


@app.get("/")
def root() -> dict:
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=HOST, port=PORT, reload=False)

