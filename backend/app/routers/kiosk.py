import json
import os
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from pydantic import BaseModel
from typing import Optional

from app.database import get_db
from app.models.user import User
from app.schemas.user import Token
from app.utils.security import create_access_token
from app.services.kiosk_face_auth import (
    decode_base64_to_frame,
    generate_face_embedding,
    save_face_image,
    find_matching_user
)

router = APIRouter(prefix="/kiosk", tags=["kiosk"])

from sqlalchemy.orm import selectinload

class FaceRegisterRequest(BaseModel):
    user_id: str
    image_base64: str

class FaceScanRequest(BaseModel):
    image_base64: str

@router.post("/register-face", status_code=status.HTTP_200_OK)
async def register_face(req: FaceRegisterRequest, db: AsyncSession = Depends(get_db)):
    # 1. Check if user exists
    stmt = select(User).options(selectinload(User.profile)).where(User.id == req.user_id)
    result = await db.execute(stmt)
    user = result.scalars().first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    try:
        # 2. Decode Image
        frame = decode_base64_to_frame(req.image_base64)
        
        # 3. Generate Embedding (will raise ValueError on quality checks)
        embedding = generate_face_embedding(frame)
        
        # 4. Save Local Image
        old_path = user.face_image_path
        new_path = save_face_image(frame, user.id)
        
        # 5. Update Database
        user.face_encoding = json.dumps(embedding.tolist())
        user.face_image_path = new_path
        
        # Also update the profile picture so it appears in the UI
        if user.profile:
            user.profile.profile_picture = req.image_base64
            
        await db.commit()
        
        # 6. Delete old image if it existed and re-registration is occurring
        if old_path:
            old_file_path = os.path.join(
                os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 
                old_path
            )
            if os.path.exists(old_file_path):
                try:
                    os.remove(old_file_path)
                except Exception:
                    pass
                    
        return {"status": "success", "message": "Face registered successfully."}
        
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {e}")

@router.post("/scan-face", response_model=Token)
async def scan_face(req: FaceScanRequest, db: AsyncSession = Depends(get_db)):
    try:
        # 1. Decode Image
        frame = decode_base64_to_frame(req.image_base64)
        
        # 2. Load all active users
        stmt = select(User).where(User.is_active == True)
        result = await db.execute(stmt)
        active_users = result.scalars().all()
        
        # 3. Perform 1-to-N Matching
        match_result = find_matching_user(frame, active_users)
        
        if match_result["status"] == "error":
            raise HTTPException(status_code=400, detail=match_result["message"])
            
        if match_result["status"] == "not_found":
            raise HTTPException(status_code=401, detail=match_result["message"])
            
        matched_user = match_result["user"]
        
        # 4. Generate identical JWT token as traditional login
        access_token = create_access_token(data={
            "sub": matched_user.phone_number,
            "role": matched_user.role
        })
        
        return {"access_token": access_token, "token_type": "bearer"}
        
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {e}")
