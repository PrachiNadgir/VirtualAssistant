from pymongo import MongoClient
from app.config import MONGODB_URI

if not MONGODB_URI:
    client = None
else:
    client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=5000)
    try:
        client.admin.command("ping")
    except Exception:
        client = None


def get_db():
    if client is None:
        raise RuntimeError("MongoDB is not configured")
    return client["VirtualAssistant"]
