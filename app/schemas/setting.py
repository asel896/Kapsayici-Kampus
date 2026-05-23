from pydantic import BaseModel, Field

class SettingBase(BaseModel):
    pomodoro: int
    short: int
    long: int
    zen_mode: bool = False
    confetti_effect: bool = False
    glow_effects: bool = False
    auto_break: bool = Field(False, alias="autoBreak")
    auto_pomodoro: bool = Field(False, alias="autoPomodoro")

class SettingResponse(SettingBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True
        populate_by_name = True

class SettingUpdate(SettingBase):
    pass