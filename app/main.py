import json
import asyncio
import random
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1 import auth, task, ai, analytics
from app.api.v1.websocket import sio_app
from app.api.v1.pomodoro import router as pomodoro_router
from app.database.session import Base, engine 
from app.models.setting import UserSetting
from app.api.v1.setting import router as setting_router
from datetime import datetime
from typing import List
from sqlalchemy import Column, Integer, text
from app.models.user import User
from app.models.task import Task
from app.models.pomodoro import Pomodoro
try:
    from app.models.badge import Badge, UserBadge
except ImportError:
    pass

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Kapsayıcı Kampüs: Akademik Odaklanma ve Kampüs Sosyal Ağı API Altyapısı"
)

app.router.redirect_slashes = False

origins = [
    "http://localhost:3000",      
    "http://localhost:5173",      
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"], 
    allow_headers=["*"], 
)

class ChatConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except Exception:
                pass

chat_manager = ChatConnectionManager()


CAMPUS_BOTS = [
    {"name": "Zeynep M. 🔥", "responses": ["Selam! Hoş geldin, ben de tam pomodoro başlatıyordum.", "Kolay gelsin! Bugün hedef kaç seans?", "Harika, odaklanmaya devam! 🚀"]},
    {"name": "Selin A. 📚", "responses": ["Aleykum selam, hoş geldin kütüphaneye!", "Selamlar, bugün vizeler için rapor hazırlıyorum ben de.", "Verimli çalışmalar herkese! ✨"]},
    {"name": "Ahmet K. ⚡", "responses": ["Selam kanka, iyi odaklanmalar!", "🤖 Kampüs asistanı yerine ben cevap vereyim dedim haha, kolay gelsin!", "Kahve molasındaydım tam, herkese başarılar."]},
    {"name": "🤖 Kampüs_Asistanı", "responses": ["Sanal kampüse hoş geldiniz! Ders çalışırken odak modunu başlatmayı unutmayın. 📝", "Harika bir çalışma günü! Eksik kısımları tamamlamak için harika bir zaman.", "Yapay zeka asistanınız aktif. Hepinize verimli seanslar dilerim! 🌟"]}
]

async def trigger_student_response(user_message: str):
    await asyncio.sleep(1.5)
    
    chosen_bot = random.choice(CAMPUS_BOTS)
    bot_reply = random.choice(chosen_bot["responses"])
    
    
    try:
        pass
    except Exception:
        pass

    ai_payload = {
        "text": bot_reply,
        "user": chosen_bot["name"],
        "timestamp": datetime.now().strftime("%H:%M")
    }
    
    await chat_manager.broadcast(json.dumps(ai_payload))

@app.get("/")
async def root():
    return {
        "status": "online",
        "message": "CampusFlow API Altyapısı Aktif!",
        "version": settings.VERSION
    }

@app.on_event("startup")
async def startup_event():
    async with engine.begin() as conn:
        await conn.execute(text("SET client_encoding TO 'UTF8';"))
        await conn.run_sync(Base.metadata.create_all)

@app.websocket("/ws/chat")
async def websocket_chat_endpoint(websocket: WebSocket):
    await chat_manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            await chat_manager.broadcast(data)
            
            try:
                parsed_data = json.loads(data)
                user_msg = parsed_data.get("text", "")
                user_name = parsed_data.get("user", "")
                
                
                is_bot = any(bot["name"] == user_name for bot in CAMPUS_BOTS)
                if not is_bot and user_msg:
                    asyncio.create_task(trigger_student_response(user_msg))
            except Exception:
                pass
                
    except WebSocketDisconnect:
        chat_manager.disconnect(websocket)

app.include_router(auth.router, prefix="/api/v1/auth", tags=["Kimlik Doğrulama"])
app.include_router(task.router, prefix="/api/v1/tasks", tags=["Görevler / Yapılacaklar"])
app.include_router(ai.router, prefix="/api/v1/ai", tags=["Yapay Zeka (Gemini Asistan)"])
app.include_router(pomodoro_router, prefix="/api/v1/pomodoro", tags=["Pomodoro"])
app.include_router(setting_router, prefix="/api/v1", tags=["Ayarlar"])
app.include_router(analytics.router, prefix="/api/v1/analytics", tags=["Dashboard / Analitikler"])

app.mount("/socket.io", app=sio_app)