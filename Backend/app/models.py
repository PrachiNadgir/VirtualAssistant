from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field, field_validator


class UserCreate(BaseModel):
    name: str
    email: str
    password: str

    @field_validator("name", "email")
    @classmethod
    def trim_text(cls, value: str) -> str:
        return value.strip()

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.lower()


class UserLogin(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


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
