from app.api import deps
from app.models.user import User
from app.models.setting import UserSetting
from app.schemas.setting import SettingResponse, SettingUpdate
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select



router = APIRouter(prefix="/settings", tags=["Kullanıcı Ayarları"])

@router.get("", response_model=SettingResponse)
async def get_user_settings(
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    result = await db.execute(
        select(UserSetting).where(UserSetting.user_id == current_user.id)
    )
    user_setting = result.scalar_one_or_none()
    
    if not user_setting:
        user_setting = UserSetting(
            user_id=current_user.id, 
            pomodoro=25, 
            short=5, 
            long=15,
            zen_mode=False,
            confetti_effect=False,
            glow_effects=False,
            auto_break=False,
            auto_pomodoro=False
        )
        db.add(user_setting)
        await db.commit()
        await db.refresh(user_setting)
        
    return user_setting

@router.put("", response_model=SettingResponse)
async def update_user_settings(
    payload: SettingUpdate,
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    result = await db.execute(
        select(UserSetting).where(UserSetting.user_id == current_user.id)
    )
    user_setting = result.scalar_one_or_none()
    
    if not user_setting:
        user_setting = UserSetting(user_id=current_user.id)
        db.add(user_setting)
        
    user_setting.pomodoro = payload.pomodoro
    user_setting.short = payload.short
    user_setting.long = payload.long
    user_setting.zen_mode = payload.zen_mode
    user_setting.confetti_effect = payload.confetti_effect
    user_setting.glow_effects = payload.glow_effects
    user_setting.auto_break = payload.auto_break
    user_setting.auto_pomodoro = payload.auto_pomodoro
    
    await db.commit()
    await db.refresh(user_setting)
    return user_setting