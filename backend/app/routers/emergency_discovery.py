from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List, Optional
import math
from datetime import datetime, timedelta
from app.database import get_db
from app.models.facility import HealthcareFacility
from app.models.live_status import FacilityLiveStatus
from app.models.doctor import Doctor
from app.schemas.facility import HealthcareFacilityResponse, FacilityLiveStatusResponse
from pydantic import BaseModel

router = APIRouter(prefix="/api/v1/emergency-discovery", tags=["emergency-discovery"])

class DoctorSummary(BaseModel):
    name: str
    specialization: str
    status: str

class EmergencyFacilityResponse(HealthcareFacilityResponse):
    live_status: Optional[FacilityLiveStatusResponse] = None
    doctors_on_duty: List[DoctorSummary] = []
    suitability_score: float = 0.0

def haversine(lat1, lon1, lat2, lon2):
    R = 6371.0
    lat1_rad = math.radians(lat1)
    lon1_rad = math.radians(lon1)
    lat2_rad = math.radians(lat2)
    lon2_rad = math.radians(lon2)
    dlon = lon2_rad - lon1_rad
    dlat = lat2_rad - lat1_rad
    a = math.sin(dlat / 2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

@router.get("/nearby", response_model=List[EmergencyFacilityResponse])
async def get_emergency_nearby(
    latitude: float,
    longitude: float,
    radius_km: float = 10.0,
    specialty: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    stmt = select(HealthcareFacility).options(
        selectinload(HealthcareFacility.services),
        selectinload(HealthcareFacility.live_status),
        selectinload(HealthcareFacility.doctors).selectinload(Doctor.live_status)
    )
    
    result = await db.execute(stmt)
    facilities = result.scalars().all()
    
    nearby = []
    now = datetime.utcnow()
    
    for f in facilities:
        dist = haversine(latitude, longitude, f.latitude, f.longitude)
        if dist > radius_km:
            continue
            
        score = 0.0
        # Base penalty for distance (further = lower score)
        score -= (dist * 2.0)
        
        # Live status scoring
        if f.live_status:
            is_fresh = (now - f.live_status.last_updated) < timedelta(minutes=10)
            if is_fresh:
                score += 10.0
            if f.live_status.emergency_status == "OPEN":
                score += 20.0
            if f.live_status.icu_available:
                score += 5.0
            if f.live_status.ambulance_available:
                score += 5.0
                
        # Huge boost if it actually is an emergency facility
        if f.has_emergency:
            score += 50.0
                
        # Gather doctors on duty and check for required specialty
        on_duty = []
        has_required_specialty = False
        
        for d in f.doctors:
            if specialty and specialty.lower() in d.specialization.lower():
                has_required_specialty = True
                
            if d.live_status and d.live_status.status == "ON_DUTY":
                # Ensure status is somewhat fresh (e.g., today)
                if (now - d.live_status.last_updated) < timedelta(hours=12):
                    on_duty.append(DoctorSummary(name=d.name, specialization=d.specialization, status="ON_DUTY"))
                    score += 2.0 # Bonus for verified doctors
                    if specialty and specialty.lower() in d.specialization.lower():
                        score += 100.0  # Massive boost for having the requested specialist currently ON DUTY!
        
        # If the facility has the requested specialist on staff (even if not currently verified on duty)
        if specialty and has_required_specialty:
            score += 30.0
                    
        fac_resp = EmergencyFacilityResponse(
            id=f.id,
            name=f.name,
            type=f.type,
            address=f.address,
            city=f.city,
            district=f.district,
            state=f.state,
            pin_code=f.pin_code,
            latitude=f.latitude,
            longitude=f.longitude,
            phone=f.phone,
            email=f.email,
            website=f.website,
            is_24_7=f.is_24_7,
            has_emergency=f.has_emergency,
            opening_hours=f.opening_hours,
            services=[], # Assuming empty list for simplicity, can map later
            distance=round(dist, 2),
            source=f.source,
            live_status=f.live_status,
            doctors_on_duty=on_duty,
            suitability_score=round(score, 2)
        )
        nearby.append(fac_resp)
        
    # Sort descending by score
    nearby.sort(key=lambda x: x.suitability_score, reverse=True)
    return nearby
