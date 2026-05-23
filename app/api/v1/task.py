from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload  

from app.api import deps
from app.models.task import Task
from app.models.user import User
from app.models.badge import Badge  
from app.schemas.task import TaskCreate, TaskOut, TaskUpdate
from app.services.badge_service import badge_service 

router = APIRouter()

# KULLANICININ TÜM GÖREVLERİNİ LİSTELE (GET)
@router.get("/", response_model=List[TaskOut])
async def get_tasks(
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    result = await db.execute(
        select(Task).where((Task.user_id == current_user.id) | (Task.user_id == None)).order_by(Task.id.asc())
    )
    return result.scalars().all()


# YENİ GÖREV EKLE (POST)
@router.post("/", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(
    task_in: TaskCreate,
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    new_task = Task(
        user_id=current_user.id,
        text=task_in.text,
        done=task_in.done,
        pomodoros=task_in.pomodoros or 1,
        completed_pomodoros=task_in.completed_pomodoros or 0,
        priority=task_in.priority,
        category=task_in.category,
        deadline=task_in.deadline
    )
    
    db.add(new_task)
    await db.commit()
    await db.refresh(new_task)
    return new_task


# KULLANICININ KAZANDIĞI ROZETLERİ VE KARİYER İSTATİSTİKLERİNİ LİSTELE (GET)
@router.get("/my-badges", status_code=status.HTTP_200_OK)
async def get_my_badges(
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    result = await db.execute(
        select(User)
        .where(User.id == current_user.id)
        .options(selectinload(User.badges))
    )
    user_with_badges = result.scalar_one()
    
    session_count = getattr(user_with_badges, "total_sessions", 0) or 0
    total_mins = session_count * 25 
    total_xp = (total_mins * 2) + (session_count * 15)
    
    current_level = (total_xp // 500) + 1
    current_level_xp = total_xp % 500
    level_progress = (current_level_xp / 500) * 100

    all_badges_result = await db.execute(select(Badge))
    all_badges = all_badges_result.scalars().all()
    
    unlocked_badge_ids = {badge.id for badge in user_with_badges.badges}
    achievements_list = []
    
    for badge in all_badges:
        has_badge = badge.id in unlocked_badge_ids or session_count >= badge.requirement
        
        if session_count >= badge.requirement:
            progress_percentage = 100
        else:
            progress_percentage = int((session_count / badge.requirement) * 100) if badge.requirement > 0 else 0

        achievements_list.append({
            "id": badge.badge_type,       
            "name": badge.title,          
            "desc": badge.description,    
            "task": f"{badge.requirement} Pomodoro Oturumu", 
            "anim": badge.icon,           
            "rarity": badge.rarity.lower() if badge.rarity else "common", 
            "xp": badge.xp_reward,        
            "progress": progress_percentage,
            "has_unlocked": has_badge     
        })

    return {
        "career": {
            "level": current_level,
            "current_level_xp": current_level_xp,
            "level_progress": level_progress,
            "total_xp": total_xp,
            "session_count": session_count,
            "total_mins": total_mins
        },
        "achievements": achievements_list
    }


# GÖREVİ GÜNCELLE / TAMAMLANDI YAP (PUT)
@router.put("/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: int,
    task_in: TaskUpdate,
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    result = await db.execute(select(Task).where(Task.id == task_id))
    task = result.scalar_one_or_none()
    
    if not task:
        raise HTTPException(status_code=404, detail="Görev bulunamadı.")
        
    task_data = task_in.model_dump(exclude_unset=True)
    for key, value in task_data.items():
        setattr(task, key, value)
        
    await db.commit()
    await db.refresh(task)

    if task.done and badge_service:
        await badge_service.check_and_award_badges(db=db, user_id=current_user.id)

    return task


# GÖREVİ SİL (DELETE)
@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: int,
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    result = await db.execute(select(Task).where(Task.id == task_id))
    task = result.scalar_one_or_none()
    
    if not task:
        raise HTTPException(status_code=404, detail="Görev bulunamadı.")
        
    await db.delete(task)
    await db.commit()
    return None