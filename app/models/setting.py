from app.database.session import Base
from sqlalchemy import Column, Integer, ForeignKey, Boolean
from sqlalchemy.orm import relationship


class UserSetting(Base):
    __tablename__ = "settings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    
    pomodoro = Column(Integer, nullable=False, default=25)  # Varsayılan 25 dk
    short = Column(Integer, nullable=False, default=5)      # Varsayılan 5 dk
    long = Column(Integer, nullable=False, default=15)      # Varsayılan 15 dk


    zen_mode = Column(Boolean, nullable=False, default=False)
    confetti_effect = Column(Boolean, nullable=False, default=False)
    glow_effects = Column(Boolean, nullable=False, default=False)
    
    auto_break = Column(Boolean, nullable=False, default=False)
    auto_pomodoro = Column(Boolean, nullable=False, default=False)

    user = relationship("User", back_populates="settings")