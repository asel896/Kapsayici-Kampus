import os
from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from pydantic import BaseModel
from typing import List
from datetime import datetime
import json

from google import genai
from google.genai import types

from app.api import deps
from app.models.task import Task
from app.models.user import User
from app.models.pomodoro import Pomodoro
from app.services.ai_services import ai_service

router = APIRouter()

client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

class ChatRequest(BaseModel):
    message: str

def get_base_system_instruction(user_name: str) -> str:
    """Yapay zekanın mikro koçluk yapmasını, kısa ve vurucu yanıtlar vermesini sağlayan sistem talimatı."""
    return (
        f"Sen CampusFlow uygulamasında mikro koçluk yapan, pratik bir yapay zeka akademik koçusun. Hitap ettiğin kişi: {user_name}.\n"
        "🔴 KESİN KURALLAR:\n"
        "1. ASLA uzun paragraflar yazma. Yanıtların maksimum 3-4 kısa cümleyi geçmesin.\n"
        "2. Vurucu ol, doğrudan cevaba/analize geç, gereksiz tebrik ve giriş cümlelerini atla.\n"
        "3. Kullanıcının verdiği hedefe özel (ders, seyahat, alışveriş vb.) tamamen mantıklı ve gerçekçi 3-4 adet alt görev üret.\n"
        "4. Asla her hedefe aynı yazılım şablonunu ('Test yap', 'Belgeleme hazırla' vb.) dönme! Örnek: Kullanıcı 'Ankara'ya git' derse; 'Bilet al', 'Valiz hazırla', 'Yolculuk rotasını kontrol et' gibi görevler türet.\n"
        "5. Samimi ol, emoji kullan ama lafı uzatma. Okuması saniyeler sürmeli."
    )

# AKILLI MAIN CHAT & OTO PLANLAYICI (POST /api/v1/ai/chat)
@router.post("/chat", status_code=status.HTTP_200_OK)
async def ai_chat(
    payload: ChatRequest,
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    if not payload.message.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mesaj alanı boş bırakılamaz."
        )

    user_name = getattr(current_user, "username", "Değerli Kampüslü")

    
    intent_prompt = (
        f"Kullanıcının yazdığı mesaj: '{payload.message}'\n\n"
        "Bu mesajın amacını analiz et ve sadece aşağıdaki 3 kelimeden birini JSON formatında dön:\n"
        "1. 'PLAN': Kullanıcı doğrudan veya dolaylı olarak bir aksiyon planı, ders çalışma stratejisi, "
        "yetiştirme çözümü istiyorsa veya bir hedefe nasıl ulaşacağını soruyorsa (örn: 'bana plan yap', 'görev ekle', "
        "'yol haritası çıkar', 'ders çalışmam lazım ne yapmalıyım', 'nasıl yetiştiririm', 'nereden başlamalıyım').\n"
        "2. 'DATA_REQUEST': Eğer kullanıcı kendi anlık verilerini, geçmişini, kaç pomodoro yaptığını veya görev listesini soruyorsa (örn: 'verilerimi getir', 'bugün ne yaptım', 'görevlerim neler').\n"
        "3. 'CHAT': Eğer sadece selam veriyorsa, genel bir soru soruyorsa veya dertleşiyorsa.\n\n"
        "Yanıt şeması tam olarak şöyle olmalı: {\"intent\": \"PLAN\"} veya {\"intent\": \"DATA_REQUEST\"} Mini veya {\"intent\": \"CHAT\"}"
    )

    intent_mode = "CHAT"
    try:
        intent_res = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=intent_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.1
            )
        )
        intent_data = json.loads(intent_res.text)
        intent_mode = intent_data.get("intent", "CHAT")
    except Exception:
        intent_mode = "CHAT"  

    
    msg_lower = payload.message.lower()
    plan_keywords = [
        "plan", "görev", "harita", "çalışmam lazım", "calismam lazim", "program",
        "yetiştir", "yetistir", "nasıl yaparım", "nasil yaparim", "ne yapmalıyım", 
        "ne yapmaliyim", "ödev", "odev", "proje", "sınav var", "sinav var"
    ]
    if any(k in msg_lower for k in plan_keywords):
        intent_mode = "PLAN"

    
    #  KULLANICI AÇIKÇA GÖREV EKLE / PLAN YAP DEDİYSE
    if intent_mode == "PLAN":
        generated_tasks = []
        estimated_pomodoros = 1
        
        try:
            # Yapay zeka servisinden çalışma planını alıyoruz
            plan = await ai_service.generate_study_plan(payload.message)
            
            
            if plan and isinstance(plan, dict):
                tasks_source = plan.get("tasks", [])
                estimated_pomodoros = plan.get("estimated_pomodoros", 1)
                
                for task_data in tasks_source:
                    task_text = task_data.get("text") if isinstance(task_data, dict) else str(task_data)
                    
                    if task_text:
                        new_task = Task(
                            user_id=current_user.id,
                            text=task_text,
                            done=False,
                            pomodoros=estimated_pomodoros,
                            completed_pomodoros=0
                        )
                        db.add(new_task)
                        generated_tasks.append(new_task)
                
                
                if generated_tasks:
                    await db.commit()
            else:
                await db.rollback()
        except Exception:
            await db.rollback() 

        prompt = (
            f"Kullanıcı senden şu konuda plan istedi: '{payload.message}'. "
            f"Sistem onun için {len(generated_tasks)} adet görevi başarıyla paneline ekledi. "
            f"Tahmini süre: {estimated_pomodoros} Pomodoro.\n"
            "Kullanıcıya görevleri başarıyla eklediğini bildiren, maksimum 1-2 cümlelik çok kısa bir mesaj yaz."
        )
        
        try:
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=prompt,
                config=types.GenerateContentConfig(system_instruction=get_base_system_instruction(user_name), temperature=0.7)
            )
            ai_response_text = response.text
        except Exception:
            ai_response_text = f"🎯 Harika! İstediğin çalışma planını hazırladım ve {len(generated_tasks)} adet görevi paneline ekledim!"

        return {
            "response": ai_response_text,
            "suggested_tips": ["Görevlerimi Listele 📋", "Pomodoro Başlat ⏱️"]
        }


    # KULLANICI ANLIK VERİLERİNİ İSTEDİYSE
    elif intent_mode == "DATA_REQUEST":
        # Aktif görevleri çek
        task_query = await db.execute(select(Task).where(Task.user_id == current_user.id, Task.done == False))
        active_tasks = task_query.scalars().all()
        tasks_text = ", ".join([f"'{t.text}'" for t in active_tasks]) if active_tasks else "Hiç aktif görevin yok."

        # Tamamlanan toplam pomodoro durumunu çek
        pomo_query = await db.execute(select(func.count(Pomodoro.id), func.sum(Pomodoro.duration)).where(Pomodoro.user_id == current_user.id))
        pomo_stats = pomo_query.all()
        total_pomo = pomo_stats[0][0] or 0
        total_mins = pomo_stats[0][1] or 0

        data_prompt = (
            f"Kullanıcı senden anlık durumunu veya verilerini istedi. Soru: '{payload.message}'\n\n"
            f"Veritabanından aldığımız anlık canlı verileri şunlar:\n"
            f"- Tamamlanan Toplam Pomodoro: {total_pomo} seans ({total_mins} dakika odaklanma)\n"
            f"- Mevcut Aktif Görevleri: [{tasks_text}]\n"
            f"- Mevcut Seviyesi: {getattr(current_user, 'level', 1)} (XP: {getattr(current_user, 'xp', 0)})\n\n"
            "Bu gerçek verileri kullanarak kullanıcının sorusuna çok kısa, net ve durum analizi yapan maksimum 2 cümlelik bir yanıt hazırla."
        )

        try:
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=data_prompt,
                config=types.GenerateContentConfig(system_instruction=get_base_system_instruction(user_name), temperature=0.4)
            )
            ai_response_text = response.text
        except Exception:
            ai_response_text = f"📊 Anlık Durumun:\n- {total_pomo} Pomodoro tamamladın.\n- Aktif Görevlerin: {tasks_text}"

        return {
            "response": ai_response_text,
            "suggested_tips": ["Verimlilik Analizi Yap ⚡"]
        }


    # NORMAL CHAT / SOHBET / GENEL SORU
    else:
        try:
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=payload.message,
                config=types.GenerateContentConfig(system_instruction=get_base_system_instruction(user_name), temperature=0.7)
            )
            ai_response_text = response.text
        except Exception:
            ai_response_text = "Seni duyuyorum dostum! Çalışmaya odaklanmak için harika bir gün, nasıl yardımcı olabilirim?"

        return {
            "response": ai_response_text
        }


# AKILLI GÜNLÜK ÖZET (POST /api/v1/ai/summarize-day)
@router.post("/summarize-day", status_code=status.HTTP_200_OK)
async def summarize_day(
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    today_str = datetime.now().strftime("%d.%m.%Y")
    
    # Bugün tamamlanan görevler
    task_result = await db.execute(
        select(Task).where(Task.user_id == current_user.id, Task.done == True)
    )
    completed_tasks = task_result.scalars().all()
    task_list_str = ", ".join([f"'{t.text}'" for t in completed_tasks]) if completed_tasks else "Henüz biten görev yok"
    
    # Bugün tamamlanan pomodorolar
    pomo_result = await db.execute(
        select(Pomodoro).where(Pomodoro.user_id == current_user.id, Pomodoro.date == today_str)
    )
    today_pomodoros = pomo_result.scalars().all()
    total_minutes = sum(p.duration for p in today_pomodoros)

    user_name = getattr(current_user, "username", "Değerli Kampüslü")
    prompt = (
        f"Bugünün Tarihi: {today_str}\n"
        f"Tamamlanan Pomodoro Seansı: {len(today_pomodoros)} seans (Toplam {total_minutes} dakika)\n"
        f"Kullanıcının Bugün Bitirdiği Görevler: [{task_list_str}].\n"
        "Bu verilere bakarak öğrenciye bugününün nasıl geçtiğine dair maksimum 3-4 cümlelik çok kısa bir 'Gün Sonu Değerlendirmesi' yaz."
    )

    try:
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=get_base_system_instruction(user_name),
                temperature=0.4,
            )
        )
        output_text = response.text
    except Exception as e:
        output_text = f"⚠️ Sistem özeti: Bugün {total_minutes} dakika odaklandın ve {len(completed_tasks)} görev bitirdin!"

    return {
        "response": output_text,
        "metrics": {
            "completed_tasks_count": len(completed_tasks),
            "total_focus_minutes": total_minutes
        }
    }


# ODAKLANMA VERİMLİLİK GERİ BİLDİRİMİ (POST /api/v1/ai/focus-feedback)
@router.post("/focus-feedback", status_code=status.HTTP_200_OK)
async def get_focus_feedback(
    db: AsyncSession = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    pomo_result = await db.execute(
        select(Pomodoro).where(Pomodoro.user_id == current_user.id)
    )
    all_sessions = pomo_result.scalars().all()
    total_sessions = len(all_sessions)
    
    if total_sessions == 0:
        return {
            "response": "Henüz veritabanında analiz edebileceğim bir odaklanma kaydın bulunmuyor sevgili dostum. Bir seans bitir, hemen analiz edeyim!"
        }
        
    hours = [p.hour for p in all_sessions if p.hour is not None]
    best_hour = max(set(hours), key=hours.count) if hours else 9
    
    user_name = getattr(current_user, "username", "Değerli Kampüslü")
    prompt = (
        f"Kullanıcının geçmişteki toplam başarılı seans sayısı: {total_sessions}.\n"
        f"İstatistiksel olarak en çok odaklandığı tepe saati (Peak Hour): Saat {best_hour}:00.\n"
        "Bu istatistiksel gerçeği kullanarak öğrenciye maksimum 2 cümlelik, nokta atışı bir verimlilik tavsiyesi yaz."
    )

    try:
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=get_base_system_instruction(user_name),
                temperature=0.6,
            )
        )
        output_text = response.text
    except Exception:
        output_text = f"Odaklanma verilerine göre en verimli saatin {best_hour}:00 civarı. Zorlu derslerini bu saate planla!"

    return {
        "response": output_text,
        "suggested_peak_hour": f"{best_hour:02d}:00"
    }


# ANLIK GERÇEK YAPAY ZEKA MOTİVASYONU (POST /api/v1/ai/motivation)
@router.post("/motivation", status_code=status.HTTP_200_OK)
async def get_motivation(
    current_user: User = Depends(deps.get_current_user)
):
    user_name = getattr(current_user, "username", "Değerli Kampüslü")
    prompt = "Şu an ders çalışmaktan yorulmuş bir öğrenciye tam kalbinden vuracak, maksimum 2 cümlelik aşırı vurucu ve kısa bir motivasyon nutuğu çek."

    try:
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=get_base_system_instruction(user_name),
                temperature=0.85,
            )
        )
        output_text = response.text
    except Exception:
        output_text = f"Yolun başındasın {user_name}, vazgeçmek yakışmaz. Şimdi derin bir nefes al ve masaya geri dön!"

    return {
        "response": output_text
    }