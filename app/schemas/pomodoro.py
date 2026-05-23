from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class PomodoroCreate(BaseModel):
    task_id: Optional[int] = None
    duration_minutes: int = 30  


class PomodoroOut(BaseModel):
    id: int
    user_id: int
    task_id: Optional[int]
    duration_minutes: int
    completed_at: datetime

    class Config:
        from_attributes = True


class StatsOut(BaseModel):
    total_pomodoros: int
    total_minutes: int
    completed_tasks_count: int
    level: int
    total_xp: int