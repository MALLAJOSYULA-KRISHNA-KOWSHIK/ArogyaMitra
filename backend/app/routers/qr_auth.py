from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.models.user import User, HealthCard, CardStatus
from app.schemas.card import (
    QRVerifyRequest, QRVerifyResponse, QRPinRequest, 
    CardSetupRequest, CardSetupResponse, CardReplaceRequest,
    CardStatusResponse, CardChangePinRequest
)
from app.schemas.user import Token
from app.utils.security import create_access_token, get_password_hash, verify_password
from app.dependencies.auth import get_current_active_user
import secrets
import hashlib
from datetime import datetime, timedelta

router = APIRouter(prefix="/auth/qr", tags=["qr_auth"])
card_router = APIRouter(prefix="/users/me/card", tags=["health_card"])

def generate_card_token() -> str:
    # 32 bytes of secure random (URL safe string)
    random_str = secrets.token_urlsafe(32)
    return f"arogyamitra://card/{random_str}"

def hash_card_token(token: str) -> str:
    return hashlib.sha256(token.encode('utf-8')).hexdigest()

# ================================
# QR AUTHENTICATION ENDPOINTS
# ================================

@router.post("/verify", response_model=QRVerifyResponse)
async def verify_qr_token(req: QRVerifyRequest, db: AsyncSession = Depends(get_db)):
    token_hash = hash_card_token(req.token)
    
    stmt = select(HealthCard).where(HealthCard.card_token_hash == token_hash)
    result = await db.execute(stmt)
    card = result.scalars().first()
    
    if not card:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="This is not a valid Arogyamitra card.")
    
    if card.status == CardStatus.LOCKED:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This card has been locked. Please use Password Login or contact support.")
    
    if card.status == CardStatus.REPLACED:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This card has been replaced and can no longer be used.")
        
    if card.locked_until and card.locked_until > datetime.utcnow():
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many incorrect attempts. Please try again later or use Password Login.")
        
    return QRVerifyResponse(verification_required=True, verification_id=card.id)

@router.post("/pin", response_model=Token)
async def verify_qr_pin(req: QRPinRequest, db: AsyncSession = Depends(get_db)):
    stmt = select(HealthCard).where(HealthCard.id == req.verification_id)
    result = await db.execute(stmt)
    card = result.scalars().first()
    
    if not card or card.status != CardStatus.ACTIVE:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or inactive card session.")
        
    if card.locked_until and card.locked_until > datetime.utcnow():
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many incorrect attempts. Please try again later or use Password Login.")
        
    if not verify_password(req.pin, card.card_pin_hash):
        card.failed_pin_attempts += 1
        attempts = card.failed_pin_attempts
        
        if attempts == 6:
            card.locked_until = datetime.utcnow() + timedelta(minutes=2)
        elif attempts == 10:
            card.locked_until = datetime.utcnow() + timedelta(minutes=6)
        elif attempts == 12:
            card.locked_until = datetime.utcnow() + timedelta(minutes=10)
        elif attempts >= 13:
            card.status = CardStatus.LOCKED
            card.locked_until = None
            
        await db.commit()
        
        if card.status == CardStatus.LOCKED:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Card permanently locked due to too many failed attempts. Please unlock it from your Profile after logging in.")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect PIN.")
        
    # Reset attempts on success
    card.failed_pin_attempts = 0
    card.locked_until = None
    card.last_used_at = datetime.utcnow()
    
    # Fetch user for JWT
    user_stmt = select(User).where(User.id == card.user_id)
    user_res = await db.execute(user_stmt)
    user = user_res.scalars().first()
    
    await db.commit()
    
    access_token = create_access_token(data={"sub": user.phone_number, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer"}


# ================================
# CARD MANAGEMENT ENDPOINTS (AUTH REQUIRED)
# ================================

@card_router.get("/status", response_model=CardStatusResponse)
async def get_card_status(current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    stmt = select(HealthCard).where(HealthCard.user_id == current_user.id).order_by(HealthCard.issued_at.desc())
    result = await db.execute(stmt)
    card = result.scalars().first()
    
    if not card:
        return CardStatusResponse(has_card=False)
        
    return CardStatusResponse(
        has_card=True, 
        status=card.status, 
        issued_at=card.issued_at,
        raw_token=card.card_token_raw if card.status == CardStatus.ACTIVE else None
    )

@card_router.post("/setup", response_model=CardSetupResponse)
async def setup_card(req: CardSetupRequest, current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    # Check if active card already exists
    stmt = select(HealthCard).where(HealthCard.user_id == current_user.id, HealthCard.status == CardStatus.ACTIVE)
    result = await db.execute(stmt)
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="You already have an active card.")
        
    raw_token = generate_card_token()
    token_hash = hash_card_token(raw_token)
    pin_hash = get_password_hash(req.pin)
    new_card = HealthCard(
        user_id=current_user.id,
        card_token_hash=token_hash,
        card_token_raw=raw_token,
        card_pin_hash=pin_hash,
        status=CardStatus.ACTIVE
    )
    db.add(new_card)
    await db.commit()
    
    return CardSetupResponse(raw_token=raw_token)

@card_router.post("/lock")
async def lock_card(current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    stmt = select(HealthCard).where(HealthCard.user_id == current_user.id, HealthCard.status == CardStatus.ACTIVE)
    result = await db.execute(stmt)
    card = result.scalars().first()
    
    if not card:
        raise HTTPException(status_code=400, detail="No active card found.")
        
    card.status = CardStatus.LOCKED
    card.locked_at = datetime.utcnow()
    await db.commit()
    return {"detail": "Card successfully locked."}

@card_router.post("/unlock")
async def unlock_card(current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    stmt = select(HealthCard).where(HealthCard.user_id == current_user.id, HealthCard.status == CardStatus.LOCKED).order_by(HealthCard.issued_at.desc())
    result = await db.execute(stmt)
    card = result.scalars().first()
    
    if not card:
        raise HTTPException(status_code=400, detail="No locked card found to unlock.")
        
    card.status = CardStatus.ACTIVE
    card.failed_pin_attempts = 0
    card.locked_until = None
    card.locked_at = None
    await db.commit()
    return {"detail": "Card successfully unlocked."}

@card_router.post("/replace", response_model=CardSetupResponse)
async def replace_card(req: CardReplaceRequest, current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    stmt = select(HealthCard).where(HealthCard.user_id == current_user.id, HealthCard.status == CardStatus.ACTIVE)
    result = await db.execute(stmt)
    old_card = result.scalars().first()
    
    if old_card:
        old_card.status = CardStatus.REPLACED
        old_card.replaced_at = datetime.utcnow()
        
    raw_token = generate_card_token()
    token_hash = hash_card_token(raw_token)
    pin_hash = get_password_hash(req.new_pin)
    
    new_card = HealthCard(
        user_id=current_user.id,
        card_token_hash=token_hash,
        card_token_raw=raw_token,
        card_pin_hash=pin_hash,
        status=CardStatus.ACTIVE
    )
    db.add(new_card)
    await db.commit()
    
    return CardSetupResponse(raw_token=raw_token)

@card_router.post("/change-pin")
async def change_pin(req: CardChangePinRequest, current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    stmt = select(HealthCard).where(HealthCard.user_id == current_user.id, HealthCard.status == CardStatus.ACTIVE)
    result = await db.execute(stmt)
    card = result.scalars().first()
    
    if not card:
        raise HTTPException(status_code=400, detail="No active card found.")
        
    if not verify_password(req.current_pin, card.card_pin_hash):
        raise HTTPException(status_code=400, detail="Incorrect current PIN.")
        
    card.card_pin_hash = get_password_hash(req.new_pin)
    await db.commit()
    return {"detail": "PIN changed successfully."}
