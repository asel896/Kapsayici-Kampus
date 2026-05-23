from typing import List, Dict
from pydantic import BaseModel


class DailyFocus(BaseModel):
    date: str          
    total_minutes: int 

class WeeklyAnalyticsOut(BaseModel):
    total_focus_time: int      
    completed_pomodoros: int    
    daily_distribution: List[DailyFocus] 

class MonthlyAnalyticsOut(BaseModel):
    total_focus_time: int
    completed_pomodoros: int
    monthly_distribution: List[DailyFocus]

class StreakOut(BaseModel):
    current_streak: int  
    longest_streak: int  