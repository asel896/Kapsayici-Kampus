from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


class UserBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str
    campus_name: Optional[str] = "Genel"

class UserCreate(UserBase):
    password: str


class UserOut(UserBase):
    id: int
    total_xp: int
    level: int
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str