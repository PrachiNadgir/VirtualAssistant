from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class UserCreate(BaseModel):
    name: str
    email: str
    password: str


class UserLogin(BaseModel):
    email: str
    password: str


class AssistantUpdate(BaseModel):
    assistantName: str
    imageURL: Optional[str] = None


class AskAssistantRequest(BaseModel):
    command: str
    timezone: Optional[str] = None


class HistoryItem(BaseModel):
    command: str
    date: datetime


class UserDocument(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    name: str
    email: str
    password: str
    assistantName: Optional[str] = None
    assistantImage: Optional[str] = None
    assistantConfigured: bool = False
    history: List[HistoryItem] = []
    createdAt: Optional[datetime] = None
    updatedAt: Optional[datetime] = None

    class Config:
        populate_by_name = True
