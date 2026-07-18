import asyncio
import json
import re
from typing import Any, Dict, Optional

import httpx

from app.config import (
    AZURE_OPENAI_API_KEY,
    AZURE_OPENAI_AUTH_SCOPE,
    AZURE_OPENAI_API_VERSION,
    AZURE_OPENAI_DEPLOYMENT,
    AZURE_OPENAI_ENDPOINT,
    GEMINI_API_KEY,
)


def build_assistant_prompt(command: str, assistant_name: str, user_name: str, timezone: str = "Asia/Kolkata") -> str:
    return f"""
You are a high-level system routing assistant named {assistant_name}, created by {user_name}.
Current Timezone: {timezone}.

Your primary job is to extract the user's spoken intent and convert it into a clean web destination or system execution pathway.

⚠️ ABSOLUTE RULES:
- Respond ONLY with valid JSON.
- Do NOT wrap the JSON in markdown blocks (like ```json). No text explanations.
- If the user wants to "open", "launch", "search", or "go to" something, you MUST resolve the best possible URL for it dynamically.
- For queries requiring computations or current events (like telling jokes, doing math, or normal chat), handle them under the "general" type.

STRICT JSON OUTPUT FORMAT:
{{
  "type": "general | open-url",
  "targetUrl": "<fully qualified URL starting with http:// or https://, OR empty string if type is general>",
  "response": "<a short, cool assistant phrase acknowledging the action>"
}}

User input: {command}
"""


def parse_json_response(raw_text: Optional[str]) -> Optional[Dict[str, Any]]:
    if not raw_text:
        return None
    match = re.search(r"\{[\s\S]*\}", raw_text)
    if not match:
        return None
    return json.loads(match.group(0))


async def azure_openai_response(command: str, assistant_name: str, user_name: str) -> Optional[Dict[str, Any]]:
    if not AZURE_OPENAI_ENDPOINT or not AZURE_OPENAI_DEPLOYMENT:
        return None

    def build_v1_base_url(endpoint: str) -> str:
        base_endpoint = endpoint.rstrip("/")
        if base_endpoint.endswith("/openai/v1"):
            return f"{base_endpoint}/"
        if base_endpoint.endswith("/openai"):
            return f"{base_endpoint}/v1/"
        return f"{base_endpoint}/openai/v1/"

    def create_client():
        from openai import OpenAI

        if AZURE_OPENAI_API_KEY:
            return OpenAI(
                base_url=build_v1_base_url(AZURE_OPENAI_ENDPOINT),
                api_key=AZURE_OPENAI_API_KEY,
            )

        from azure.identity import DefaultAzureCredential, get_bearer_token_provider

        token_provider = get_bearer_token_provider(
            DefaultAzureCredential(),
            AZURE_OPENAI_AUTH_SCOPE,
        )
        return OpenAI(
            base_url=build_v1_base_url(AZURE_OPENAI_ENDPOINT),
            api_key=token_provider,
        )

    def request_response() -> str:
        client = create_client()
        response = client.responses.create(
            model=AZURE_OPENAI_DEPLOYMENT,
            instructions=build_assistant_prompt(command, assistant_name, user_name),
            input=command,
            temperature=0.9,
            top_p=0.95,
            max_output_tokens=300,
        )
        return response.output_text

    try:
        raw_text = await asyncio.to_thread(request_response)
        return parse_json_response(raw_text)
    except Exception as exc:
        print(f"Azure OpenAI Error: {exc}")
        return None


async def gemini_response(command: str, assistant_name: str, user_name: str) -> Optional[Dict[str, Any]]:
    if not GEMINI_API_KEY:
        return await azure_openai_response(command, assistant_name, user_name)

    prompt = build_assistant_prompt(command, assistant_name, user_name)
    api_url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key={GEMINI_API_KEY}"

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(
                api_url,
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {"temperature": 0.9, "topP": 0.95, "topK": 40},
                },
                headers={"Content-Type": "application/json"},
            )
            response.raise_for_status()
            data = response.json()
            if not data.get("candidates"):
                return None
            raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
            return parse_json_response(raw_text) or await azure_openai_response(command, assistant_name, user_name)
    except Exception as exc:
        print(f"Gemini Error: {exc}")
        return await azure_openai_response(command, assistant_name, user_name)
