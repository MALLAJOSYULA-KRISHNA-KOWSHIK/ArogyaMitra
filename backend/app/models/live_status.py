from sqlalchemy import Column, String, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
import uuid
import datetime
from app.database import Base

class FacilityLiveStatus(Base):
    __tablename__ = "facility_live_status"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    facility_id = Column(String, ForeignKey("healthcare_facilities.id"), unique=True, nullable=False)
    
    emergency_status = Column(String, default="UNKNOWN") # "OPEN", "CLOSED", "UNKNOWN"
    cardiology_status = Column(String, default="UNKNOWN") # "AVAILABLE", "UNAVAILABLE", "UNKNOWN"
    icu_available = Column(Boolean, default=False)
    ambulance_available = Column(Boolean, default=False)
    
    last_updated = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    facility = relationship("HealthcareFacility", back_populates="live_status")

class DoctorLiveStatus(Base):
    __tablename__ = "doctor_live_status"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    doctor_id = Column(String, ForeignKey("doctors.id"), unique=True, nullable=False)
    
    status = Column(String, default="UNKNOWN") # "ON_DUTY", "OFF_DUTY", "BUSY", "UNKNOWN"
    department = Column(String)
    available_from = Column(String) # e.g. "09:00"
    available_until = Column(String) # e.g. "17:00"
    
    last_updated = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    doctor = relationship("Doctor", back_populates="live_status")
