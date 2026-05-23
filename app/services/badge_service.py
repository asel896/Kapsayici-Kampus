from app.models.badge import Badge
from app.models.task import Task
from app.models.user import User
from app.models.pomodoro import Pomodoro  
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import func


class BadgeService:
    async def check_and_award_badges(self, db: AsyncSession, user_id: int):
        
        # GÖREV İSTATİSTİKLERİNİ HESAPLA
        all_tasks_query = await db.execute(
            select(Task).where(Task.user_id == user_id, Task.done == True)
        )
        completed_all_tasks = all_tasks_query.scalars().all()
        completed_tasks_count = len(completed_all_tasks)

        # Yapay Zeka görevleri kontrolü
        ai_tasks_count = sum(
            1 for t in completed_all_tasks 
            if t.text and ("-" in t.text or "Konu Tekrarı" in t.text or "Soru Çözümü" in t.text)
        )

        # POMODORO (SEANS) İSTATİSTİKLERİNİ HESAPLA 
        pomodoro_query = await db.execute(
            select(Pomodoro).where(Pomodoro.user_id == user_id, Pomodoro.mode == "pomodoro")
        )
        user_pomodoros = pomodoro_query.scalars().all()
        total_sessions_count = len(user_pomodoros)

        total_focus_minutes = sum(p.duration for p in user_pomodoros if p.duration)

        
        # KULLANICIYI VE ROZETLERİNİ GETİR
        user_query = await db.execute(
            select(User).where(User.id == user_id).options(selectinload(User.badges))
        )
        user = user_query.scalar_one_or_none()
        
        if not user:
            return []  

        
        if hasattr(user, "total_sessions"):
            user.total_sessions = total_sessions_count
            db.add(user)

        
        badges_query = await db.execute(select(Badge))
        all_badges = badges_query.scalars().all()

        
        newly_awarded_badges = []

        
        # ROZET KAZANMA MANTIĞINI İŞLET
        for badge in all_badges:
            if badge in user.badges:
                continue

            b_type = getattr(badge, "badge_type", None)
            b_req = getattr(badge, "requirement", 0)

            is_qualified = False

            # Normal Görev Sayısı Rozeti
            if b_type == "completed_tasks" and completed_tasks_count >= b_req:
                is_qualified = True

            # Yapay Zeka Görevi Rozeti
            elif b_type == "ai_tasks" and ai_tasks_count >= b_req:
                is_qualified = True

            # Toplam Seans Sayısı Rozeti 
            elif b_type == "total_sessions" and total_sessions_count >= b_req:
                is_qualified = True

            # Toplam Odaklanma Süresi Rozeti 
            elif b_type == "total_focus_time" and total_focus_minutes >= b_req:
                is_qualified = True
                
            # İlk Seans/İlk Adım Rozeti 
            elif b_type == "first" and (total_sessions_count >= 1 or completed_tasks_count >= 1):
                is_qualified = True

            # Eğer şartları sağlıyorsa rozeti kullanıcıya ver
            if is_qualified:
                user.badges.append(badge)
                newly_awarded_badges.append({
                    "id": badge.id,
                    "name": badge.name,
                    "anim": badge.anim,
                    "rarity": badge.rarity,
                    "xp_reward": badge.xp_reward
                })

        
        if newly_awarded_badges:
            await db.commit()

        
        return newly_awarded_badges

badge_service = BadgeService()