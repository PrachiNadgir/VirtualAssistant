import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BASE_DIR / ".env"
if ENV_FILE.exists():
    load_dotenv(ENV_FILE)

PORT = int(os.getenv("PORT", "3000"))
HOST = os.getenv("HOST", "0.0.0.0")
MONGODB_URI = os.getenv("MONGODB_URI") or os.getenv("MONGO_URI")
JWT_SECRET = os.getenv("JWT_SECRET", "dev-secret")
CLIENT_URL = os.getenv("CLIENT_URL", "http://localhost:5173")
CLOUDINARY_API_KEY = os.getenv("CLOUDINARY_API_KEY")
CLOUDINARY_API_SECRET = os.getenv("CLOUDINARY_API_SECRET")
CLOUDINARY_CLOUD_NAME = os.getenv("CLOUDINARY_CLOUD_NAME")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
AZURE_OPENAI_ENDPOINT = os.getenv("AZURE_OPENAI_ENDPOINT")
AZURE_OPENAI_API_KEY = os.getenv("AZURE_OPENAI_API_KEY")
AZURE_OPENAI_DEPLOYMENT = os.getenv("AZURE_OPENAI_DEPLOYMENT")
AZURE_OPENAI_API_VERSION = os.getenv("AZURE_OPENAI_API_VERSION", "2024-04-01-preview")
AZURE_OPENAI_AUTH_SCOPE = os.getenv("AZURE_OPENAI_AUTH_SCOPE", "https://ai.azure.com/.default")
YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY")
JARVIS_API_KEY = os.getenv("JARVIS_API_KEY")
