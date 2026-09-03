"""
Admin Dashboard API Router
Provides system-level hospital management for SUPER_ADMIN users.
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import func, or_
from typing import List, Optional
from pydantic import BaseModel
import uuid
import logging
from datetime import date

from app.database import get_db
from app.models.user import User, UserProfile, Role, Gender
from app.models.facility import HealthcareFacility
from app.models.doctor import Doctor
from app.models.appointment import Appointment
from app.dependencies.auth import require_role
from app.utils.security import get_password_hash

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin", tags=["admin"])

# --- Pydantic Schemas ---

class AdminDashboardResponse(BaseModel):
    total_hospitals: int
    active_hospitals: int
    inactive_hospitals: int

class HospitalLoginCredentials(BaseModel):
    phone_number: str
    password: str
    full_name: str = "Hospital Admin"

class HospitalCreateRequest(BaseModel):
    name: str
    type: str = "Hospital"
    address: str
    city: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    pin_code: Optional[str] = None
    latitude: float
    longitude: float
    phone: Optional[str] = None
    email: Optional[str] = None
    is_24_7: bool = False
    has_emergency: bool = False
    opening_hours: Optional[str] = None
    # Login credentials for the hospital user
    login: HospitalLoginCredentials

class HospitalUpdateRequest(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    pin_code: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    is_24_7: Optional[bool] = None
    has_emergency: Optional[bool] = None
    opening_hours: Optional[str] = None
    is_active: Optional[bool] = None

class HospitalListResponse(BaseModel):
    id: str
    name: str
    type: str
    address: str
    city: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    latitude: float
    longitude: float
    phone: Optional[str] = None
    email: Optional[str] = None
    is_24_7: bool
    has_emergency: bool
    opening_hours: Optional[str] = None
    is_active: bool
    admin_phone: Optional[str] = None
    admin_name: Optional[str] = None

    class Config:
        from_attributes = True


# --- Endpoints ---

@router.get("/dashboard", response_model=AdminDashboardResponse)
async def get_admin_dashboard(
    current_user: User = Depends(require_role([Role.SUPER_ADMIN])),
    db: AsyncSession = Depends(get_db)
):
    """Get admin dashboard statistics."""
    total_stmt = select(func.count(HealthcareFacility.id))
    total_res = await db.execute(total_stmt)
    total = total_res.scalar() or 0

    active_stmt = select(func.count(HealthcareFacility.id)).where(
        HealthcareFacility.is_active == True
    )
    active_res = await db.execute(active_stmt)
    active = active_res.scalar() or 0

    return AdminDashboardResponse(
        total_hospitals=total,
        active_hospitals=active,
        inactive_hospitals=total - active
    )


@router.get("/hospitals", response_model=List[HospitalListResponse])
async def list_hospitals(
    search: Optional[str] = Query(None, description="Search by name, city, or type"),
    current_user: User = Depends(require_role([Role.SUPER_ADMIN])),
    db: AsyncSession = Depends(get_db)
):
    """List all hospitals with optional search."""
    stmt = select(HealthcareFacility)

    if search:
        search_pattern = f"%{search}%"
        stmt = stmt.where(
            or_(
                HealthcareFacility.name.ilike(search_pattern),
                HealthcareFacility.city.ilike(search_pattern),
                HealthcareFacility.type.ilike(search_pattern),
            )
        )

    stmt = stmt.order_by(HealthcareFacility.name)
    result = await db.execute(stmt)
    facilities = result.scalars().all()

    # For each facility, find the admin user
    response = []
    for facility in facilities:
        admin_stmt = select(User).options(
            selectinload(User.profile)
        ).where(
            User.managed_facility_id == facility.id,
            User.role == Role.ADMIN
        )
        admin_res = await db.execute(admin_stmt)
        admin_user = admin_res.scalars().first()

        response.append(HospitalListResponse(
            id=facility.id,
            name=facility.name,
            type=facility.type,
            address=facility.address,
            city=facility.city,
            district=facility.district,
            state=facility.state,
            latitude=facility.latitude,
            longitude=facility.longitude,
            phone=facility.phone,
            email=facility.email,
            is_24_7=facility.is_24_7,
            has_emergency=facility.has_emergency,
            opening_hours=facility.opening_hours,
            is_active=facility.is_active if facility.is_active is not None else True,
            admin_phone=admin_user.phone_number if admin_user else None,
            admin_name=admin_user.profile.full_name if admin_user and admin_user.profile else None,
        ))

    return response


@router.get("/hospitals/{hospital_id}", response_model=HospitalListResponse)
async def get_hospital(
    hospital_id: str,
    current_user: User = Depends(require_role([Role.SUPER_ADMIN])),
    db: AsyncSession = Depends(get_db)
):
    """Get a single hospital's details."""
    stmt = select(HealthcareFacility).where(HealthcareFacility.id == hospital_id)
    result = await db.execute(stmt)
    facility = result.scalars().first()

    if not facility:
        raise HTTPException(status_code=404, detail="Hospital not found")

    admin_stmt = select(User).options(
        selectinload(User.profile)
    ).where(
        User.managed_facility_id == facility.id,
        User.role == Role.ADMIN
    )
    admin_res = await db.execute(admin_stmt)
    admin_user = admin_res.scalars().first()

    return HospitalListResponse(
        id=facility.id,
        name=facility.name,
        type=facility.type,
        address=facility.address,
        city=facility.city,
        district=facility.district,
        state=facility.state,
        latitude=facility.latitude,
        longitude=facility.longitude,
        phone=facility.phone,
        email=facility.email,
        is_24_7=facility.is_24_7,
        has_emergency=facility.has_emergency,
        opening_hours=facility.opening_hours,
        is_active=facility.is_active if facility.is_active is not None else True,
        admin_phone=admin_user.phone_number if admin_user else None,
        admin_name=admin_user.profile.full_name if admin_user and admin_user.profile else None,
    )


@router.post("/hospitals", response_model=HospitalListResponse, status_code=status.HTTP_201_CREATED)
async def create_hospital(
    data: HospitalCreateRequest,
    current_user: User = Depends(require_role([Role.SUPER_ADMIN])),
    db: AsyncSession = Depends(get_db)
):
    """Create a new hospital and its login credentials."""
    # Check if phone number already taken
    existing_stmt = select(User).where(User.phone_number == data.login.phone_number)
    existing_res = await db.execute(existing_stmt)
    if existing_res.scalars().first():
        raise HTTPException(
            status_code=400,
            detail="This hospital login phone number is already in use."
        )

    # Create the facility
    facility_id = str(uuid.uuid4())
    facility = HealthcareFacility(
        id=facility_id,
        name=data.name,
        type=data.type,
        address=data.address,
        city=data.city,
        district=data.district,
        state=data.state,
        pin_code=data.pin_code,
        latitude=data.latitude,
        longitude=data.longitude,
        phone=data.phone,
        email=data.email,
        is_24_7=data.is_24_7,
        has_emergency=data.has_emergency,
        opening_hours=data.opening_hours,
        source="arogyamitra",
        verified=True,
        is_active=True,
    )
    db.add(facility)
    await db.flush()

    # Create the hospital admin user
    hashed_password = get_password_hash(data.login.password)
    hospital_user = User(
        id=str(uuid.uuid4()),
        phone_number=data.login.phone_number,
        hashed_password=hashed_password,
        role=Role.ADMIN,
        managed_facility_id=facility_id,
    )
    db.add(hospital_user)
    await db.flush()

    # Create user profile
    hospital_profile = UserProfile(
        id=str(uuid.uuid4()),
        user_id=hospital_user.id,
        full_name=data.login.full_name,
        date_of_birth=date(2000, 1, 1),
        gender=Gender.OTHER,
        village_town=data.city or "City",
        district=data.district or "District",
        state=data.state or "State",
    )
    db.add(hospital_profile)

    await db.commit()

    logger.info(f"[ADMIN] Hospital created: {data.name} (ID: {facility_id}) by admin {current_user.id}")

    return HospitalListResponse(
        id=facility.id,
        name=facility.name,
        type=facility.type,
        address=facility.address,
        city=facility.city,
        district=facility.district,
        state=facility.state,
        latitude=facility.latitude,
        longitude=facility.longitude,
        phone=facility.phone,
        email=facility.email,
        is_24_7=facility.is_24_7,
        has_emergency=facility.has_emergency,
        opening_hours=facility.opening_hours,
        is_active=True,
        admin_phone=hospital_user.phone_number,
        admin_name=data.login.full_name,
    )


@router.put("/hospitals/{hospital_id}", response_model=HospitalListResponse)
async def update_hospital(
    hospital_id: str,
    data: HospitalUpdateRequest,
    current_user: User = Depends(require_role([Role.SUPER_ADMIN])),
    db: AsyncSession = Depends(get_db)
):
    """Update hospital administrative details."""
    stmt = select(HealthcareFacility).where(HealthcareFacility.id == hospital_id)
    result = await db.execute(stmt)
    facility = result.scalars().first()

    if not facility:
        raise HTTPException(status_code=404, detail="Hospital not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(facility, key, value)

    await db.commit()
    await db.refresh(facility)

    # Get admin user info
    admin_stmt = select(User).options(
        selectinload(User.profile)
    ).where(
        User.managed_facility_id == facility.id,
        User.role == Role.ADMIN
    )
    admin_res = await db.execute(admin_stmt)
    admin_user = admin_res.scalars().first()

    logger.info(f"[ADMIN] Hospital updated: {facility.name} (ID: {hospital_id}) by admin {current_user.id}")

    return HospitalListResponse(
        id=facility.id,
        name=facility.name,
        type=facility.type,
        address=facility.address,
        city=facility.city,
        district=facility.district,
        state=facility.state,
        latitude=facility.latitude,
        longitude=facility.longitude,
        phone=facility.phone,
        email=facility.email,
        is_24_7=facility.is_24_7,
        has_emergency=facility.has_emergency,
        opening_hours=facility.opening_hours,
        is_active=facility.is_active if facility.is_active is not None else True,
        admin_phone=admin_user.phone_number if admin_user else None,
        admin_name=admin_user.profile.full_name if admin_user and admin_user.profile else None,
    )


@router.delete("/hospitals/{hospital_id}", status_code=status.HTTP_200_OK)
async def deactivate_hospital(
    hospital_id: str,
    current_user: User = Depends(require_role([Role.SUPER_ADMIN])),
    db: AsyncSession = Depends(get_db)
):
    """Soft-delete (deactivate) a hospital."""
    stmt = select(HealthcareFacility).where(HealthcareFacility.id == hospital_id)
    result = await db.execute(stmt)
    facility = result.scalars().first()

    if not facility:
        raise HTTPException(status_code=404, detail="Hospital not found")

    facility.is_active = False
    await db.commit()

    logger.info(f"[ADMIN] Hospital deactivated: {facility.name} (ID: {hospital_id}) by admin {current_user.id}")

    return {"message": f"Hospital '{facility.name}' has been deactivated."}
