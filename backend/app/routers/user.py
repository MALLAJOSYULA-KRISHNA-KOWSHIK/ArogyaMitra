from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.models.user import User, UserProfile
from app.schemas.user import UserResponse, UserProfileCreate
from app.dependencies.auth import get_current_active_user
from sqlalchemy.orm import selectinload
from app.utils.face import get_face_embedding

router = APIRouter(prefix="/users", tags=["users"])

@router.get("/me", response_model=UserResponse)
async def read_user_me(current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    stmt = select(User).options(selectinload(User.profile)).where(User.id == current_user.id)
    result = await db.execute(stmt)
    return result.scalars().first()

@router.put("/me", response_model=UserResponse)
async def update_user_me(profile_update: UserProfileCreate, current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    stmt = select(User).options(selectinload(User.profile)).where(User.id == current_user.id)
    result = await db.execute(stmt)
    user = result.scalars().first()
    
    if not user.profile:
        # Create profile if missing
        profile_data = profile_update.model_dump(exclude={"face_image"})
        if profile_update.face_image:
            profile_data["profile_picture"] = profile_update.face_image
        new_profile = UserProfile(user_id=user.id, **profile_data)
    else:
        # Update existing profile
        update_data = profile_update.model_dump(exclude={"face_image"}, exclude_unset=True)
        if profile_update.face_image:
            update_data["profile_picture"] = profile_update.face_image
            
        for key, value in update_data.items():
            setattr(user.profile, key, value)
            
    await db.commit()
    stmt = select(User).options(selectinload(User.profile)).where(User.id == current_user.id)
    result = await db.execute(stmt)
    return result.scalars().first()
