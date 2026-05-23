from app.database.session import Base
from sqlalchemy import Column, Integer, String, ForeignKey, Table
from sqlalchemy.orm import relationship


user_badges = Table(
    "user_badges",
    Base.metadata,
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("badge_id", String, ForeignKey("badges.id", ondelete="CASCADE"), primary_key=True)
)

class Badge(Base):
    __tablename__ = "badges"

    id = Column(String, primary_key=True, index=True)
    
    name = Column(String, unique=True, nullable=False)        
    
    description = Column(String, nullable=False)  
    
    anim = Column(String, nullable=False)         
    
    badge_type = Column(String, nullable=False)  
     
    requirement = Column(Integer, nullable=False)  

    xp_reward = Column(Integer, default=100, nullable=False)  
    
    rarity = Column(String, default="common", nullable=False) 

    users = relationship("User", secondary=user_badges, back_populates="badges")