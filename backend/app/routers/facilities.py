from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import func
from typing import List, Optional
import math
from app.database import get_db
from app.models.facility import HealthcareFacility, Service
from app.schemas.facility import HealthcareFacilityResponse, HealthcareFacilityCreate, FacilityLiveStatusResponse, HeartbeatUpdate
from app.models.user import Role
from app.models.live_status import FacilityLiveStatus
from app.dependencies.auth import get_current_active_user, require_role
from app.services.leapleaf_client import get_nearby_hospitals
from datetime import datetime
import asyncio
import uuid

router = APIRouter(prefix="/facilities", tags=["facilities"])

# Haversine formula for distance calculation in Python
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
    distance = R * c
    return distance

def is_unrelated_specialty(name: str, requested_specialty: str) -> bool:
    if not requested_specialty or not name:
        return False
        
    specialty_keywords = {
        "Cardiology": ["heart", "cardiac", "cardio"],
        "Ophthalmology": ["eye", "vision", "ophthal", "retina", "lasik"],
        "Dentistry": ["dental", "dentist", "tooth", "teeth", "orthodontic"],
        "Gynecology": ["maternity", "women", "gyneco", "obstetric", "pregnancy"],
        "Dermatology": ["skin", "derma", "hair"],
        "Orthopedics": ["ortho", "bone", "joint"],
        "Pediatrics": ["child", "pediatric", "children", "kids"],
        "Neurology": ["neuro", "brain", "spine"],
        "ENT": ["ent", "ear", "nose", "throat"]
    }
    
    name_lower = name.lower()
    
    req_keywords = specialty_keywords.get(requested_specialty, [])
    if any(k in name_lower for k in req_keywords):
        return False
        
    for specialty, keywords in specialty_keywords.items():
        if specialty == requested_specialty:
            continue
        # Only match whole words for short keywords to avoid false positives (like 'ear' in 'heart')
        for k in keywords:
            if len(k) <= 3:
                if f" {k} " in f" {name_lower} ":
                    return True
            else:
                if k in name_lower:
                    return True
            
    return False

@router.get("/nearby", response_model=List[HealthcareFacilityResponse])
async def get_nearby_facilities(
    latitude: float,
    longitude: float,
    radius: float = 10.0,
    facility_type: Optional[str] = None,
    specialty: Optional[str] = None,
    care_type: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    from app.models.doctor import Doctor
    stmt = select(HealthcareFacility).options(
        selectinload(HealthcareFacility.services), 
        selectinload(HealthcareFacility.doctors).selectinload(Doctor.live_status)
    ).where(HealthcareFacility.is_active != False)
    if facility_type:
        stmt = stmt.where(HealthcareFacility.type == facility_type)
        
    # Execute DB query first
    db_result = await db.execute(stmt)
    
    # Then fetch external hospitals (Overpass API)
    try:
        api_results = await get_nearby_hospitals(latitude, longitude, radius)
    except Exception as e:
        import logging
        logging.getLogger(__name__).error(f"External API error (ignored): {e}")
        api_results = []
    
    import logging
    logger = logging.getLogger(__name__)
    logger.info(f"Requested specialty: {specialty}")
    logger.info(f"Requested care_type: {care_type}")
    
    local_facilities = db_result.scalars().all()
    
    nearby = []
    irrelevant_count = 0
    
    # Process local facilities
    for facility in local_facilities:
        dist = haversine(latitude, longitude, facility.latitude, facility.longitude)
        if dist <= radius:
            facility.distance = round(dist, 2)
            facility.source = "arogyamitra"
            
            # Calculate relevance score
            relevance = 0
            has_specialty = False
            
            if specialty:
                for doc in facility.doctors:
                    if specialty.lower() in doc.specialization.lower():
                        has_specialty = True
                        if doc.live_status and doc.live_status.status == "ON_DUTY":
                            relevance += 100
                        else:
                            relevance += 30
            
            if care_type == "emergency" and facility.has_emergency:
                relevance += 50
                
            if facility.type.upper() == "HOSPITAL":
                relevance += 10
                
            is_unrelated = False
            if specialty:
                if facility.type.upper() == "SPECIALIST" and not has_specialty:
                    is_unrelated = True
                if is_unrelated_specialty(facility.name, specialty):
                    is_unrelated = True
                    
            if is_unrelated:
                irrelevant_count += 1
                continue
                
            setattr(facility, "relevance", relevance)
            setattr(facility, "has_requested_specialty", has_specialty)
            
            nearby.append(facility)
            
    # Process external facilities
    for ext_fac in api_results:
        # Distance might already be calculated by the API, but let's recalculate if missing
        dist = ext_fac.get("distance")
        if dist is None:
            dist = haversine(latitude, longitude, ext_fac["latitude"], ext_fac["longitude"])
            
        if dist <= radius:
            # We construct a mock object that fits the response schema perfectly
            mock_facility = HealthcareFacility(
                id=ext_fac["id"],
                name=ext_fac["name"],
                type=ext_fac["type"],
                latitude=ext_fac["latitude"],
                longitude=ext_fac["longitude"],
                address=ext_fac.get("address") or "Unknown Address",
                phone=ext_fac.get("phone"),
                is_24_7=False,
                has_emergency=False,
                city=None,
                district=None,
                state=None,
                pin_code=None,
                email=None,
                website=None,
                opening_hours=None
            )
            # Monkey-patch attributes needed for Pydantic
            # Calculate basic relevance for external facilities
            relevance = 0
            if care_type == "emergency":
                # Check name for emergency/hospital clues
                name_lower = ext_fac.get("name", "").lower()
                if "emergency" in name_lower or "trauma" in name_lower:
                    relevance += 30
                    mock_facility.has_emergency = True
                elif "hospital" in name_lower:
                    relevance += 10
            elif ext_fac.get("type", "").upper() == "HOSPITAL":
                relevance += 10
                
            if specialty and is_unrelated_specialty(ext_fac.get("name", ""), specialty):
                irrelevant_count += 1
                continue
                
            # We don't have doctor data for OSM, so we can't verify specialty confidently
            setattr(mock_facility, "distance", round(dist, 2))
            setattr(mock_facility, "source", "leapleaf")
            setattr(mock_facility, "services", []) # External API doesn't provide these detailed services
            setattr(mock_facility, "relevance", relevance)
            setattr(mock_facility, "has_requested_specialty", False)
            nearby.append(mock_facility)
            
    # Sort all by relevance (descending) and then distance (ascending)
    nearby.sort(key=lambda x: (-getattr(x, "relevance", 0), x.distance))
    
    logger.info(f"Total facilities checked: {len(local_facilities) + len(api_results)}")
    logger.info(f"Relevant facilities: {len(nearby)}")
    logger.info(f"Irrelevant facilities filtered: {irrelevant_count}")
    logger.info(f"Final facilities returned: {len(nearby)}")
    
    return nearby

@router.get("/", response_model=List[HealthcareFacilityResponse])
async def get_facilities(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db)
):
    stmt = select(HealthcareFacility).options(selectinload(HealthcareFacility.services)).where(HealthcareFacility.is_active != False).offset(skip).limit(limit)
    result = await db.execute(stmt)
    return result.scalars().all()

@router.get("/{id}", response_model=HealthcareFacilityResponse)
async def get_facility(id: str, db: AsyncSession = Depends(get_db)):
    stmt = select(HealthcareFacility).options(selectinload(HealthcareFacility.services)).where(HealthcareFacility.id == id)
    result = await db.execute(stmt)
    facility = result.scalars().first()
    if not facility:
        raise HTTPException(status_code=404, detail="Facility not found")
    return facility

@router.post("/", response_model=HealthcareFacilityResponse, dependencies=[Depends(require_role([Role.ADMIN]))])
async def create_facility(facility: HealthcareFacilityCreate, db: AsyncSession = Depends(get_db)):
    db_facility = HealthcareFacility(**facility.model_dump())
    db.add(db_facility)
    await db.commit()
    await db.refresh(db_facility)
    return db_facility

@router.get("/{id}/live-status", response_model=FacilityLiveStatusResponse)
async def get_live_status(id: str, db: AsyncSession = Depends(get_db)):
    stmt = select(FacilityLiveStatus).where(FacilityLiveStatus.facility_id == id)
    result = await db.execute(stmt)
    status = result.scalars().first()
    if not status:
        raise HTTPException(status_code=404, detail="Live status not found for this facility")
    return status

@router.post("/{id}/heartbeat", response_model=FacilityLiveStatusResponse)
async def update_heartbeat(id: str, heartbeat: HeartbeatUpdate, db: AsyncSession = Depends(get_db)):
    # Note: In a real app, verify the user belongs to the facility
    stmt = select(FacilityLiveStatus).where(FacilityLiveStatus.facility_id == id)
    result = await db.execute(stmt)
    status = result.scalars().first()
    
    if not status:
        # Create a new one if it doesn't exist
        status = FacilityLiveStatus(
            id=str(uuid.uuid4()),
            facility_id=id,
            emergency_status=heartbeat.emergency_status or "UNKNOWN",
            cardiology_status=heartbeat.cardiology_status or "UNKNOWN",
            icu_available=heartbeat.icu_available if heartbeat.icu_available is not None else False,
            ambulance_available=heartbeat.ambulance_available if heartbeat.ambulance_available is not None else False
        )
        db.add(status)
    else:
        if heartbeat.emergency_status is not None:
            status.emergency_status = heartbeat.emergency_status
        if heartbeat.cardiology_status is not None:
            status.cardiology_status = heartbeat.cardiology_status
        if heartbeat.icu_available is not None:
            status.icu_available = heartbeat.icu_available
        if heartbeat.ambulance_available is not None:
            status.ambulance_available = heartbeat.ambulance_available
        status.last_updated = datetime.utcnow()
        
    await db.commit()
    await db.refresh(status)
    return status
