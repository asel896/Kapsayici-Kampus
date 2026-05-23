from datetime import datetime
from pydantic import BaseModel
from typing import Optional


# Ortak Görev Alanları
class TaskBase(BaseModel):
    text: str
    done: Optional[bool] = False
    pomodoros: Optional[int] = 1
    completed_pomodoros: Optional[int] = 0
    priority: Optional[str] = "normal"  # high, normal, low
    category: Optional[str] = "study"   # study, work, health, personal
    deadline: Optional[str] = None      # "YYYY-MM-DD" string veya None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    text: Optional[str] = None
    done: Optional[bool] = None
    pomodoros: Optional[int] = None
    completed_pomodoros: Optional[int] = None
    priority: Optional[str] = None
    category: Optional[str] = None
    deadline: Optional[str] = None


class TaskOut(TaskBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True