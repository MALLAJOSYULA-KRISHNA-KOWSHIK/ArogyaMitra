from sqlalchemy import Column, String, DateTime, Enum as SQLEnum, Integer, Date, ForeignKey, Boolean
from sqlalchemy.orm import relationship
import enum
import uuid
from datetime import datetime
from app.database import Base

class Role(str, enum.Enum):
    PATIENT = "PATIENT"
    DOCTOR = "DOCTOR"
    HEALTH_WORKER = "HEALTH_WORKER"
    ADMIN = "ADMIN"
    SUPER_ADMIN = "SUPER_ADMIN"

class Gender(str, enum.Enum):
    MALE = "MALE"
    FEMALE = "FEMALE"
    OTHER = "OTHER"

class CardStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    LOCKED = "LOCKED"
    REPLACED = "REPLACED"

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    phone_number = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=True)
    hashed_password = Column(String, nullable=False)
    role = Column(SQLEnum(Role), default=Role.PATIENT, nullable=False)
    managed_facility_id = Column(String, ForeignKey("healthcare_facilities.id"), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    is_super_admin = Column(Boolean, default=False, nullable=False)
    face_encoding = Column(String, nullable=True) # Will store JSON array of floats (128-d)
    face_image_path = Column(String, nullable=True) # Local path to raw image
    created_at = Column(DateTime, default=datetime.utcnow)
    
    profile = relationship("UserProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    managed_facility = relationship("HealthcareFacility")
    health_cards = relationship("HealthCard", back_populates="user", cascade="all, delete-orphan")

class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), unique=True)
    full_name = Column(String, nullable=False)
    date_of_birth = Column(Date, nullable=False)
    gender = Column(SQLEnum(Gender), nullable=False)
    village_town = Column(String, nullable=False)
    district = Column(String, nullable=False)
    state = Column(String, nullable=False)
    preferred_language = Column(String, default="en")
    blood_group = Column(String, nullable=True)
    profile_picture = Column(String, nullable=True) # Will store base64 string

    user = relationship("User", back_populates="profile")

class HealthCard(Base):
    __tablename__ = "health_cards"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    card_token_hash = Column(String, nullable=False, unique=True, index=True)
    card_token_raw = Column(String, nullable=True)
    card_pin_hash = Column(String, nullable=False)
    status = Column(SQLEnum(CardStatus), default=CardStatus.ACTIVE, nullable=False)
    issued_at = Column(DateTime, default=datetime.utcnow)
    last_used_at = Column(DateTime, nullable=True)
    locked_at = Column(DateTime, nullable=True)
    replaced_at = Column(DateTime, nullable=True)
    failed_pin_attempts = Column(Integer, default=0, nullable=False)
    locked_until = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="health_cards")
