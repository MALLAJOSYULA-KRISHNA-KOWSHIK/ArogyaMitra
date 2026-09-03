from pydantic import BaseModel, constr
from typing import Optional
from datetime import datetime
from app.models.user import CardStatus

class QRVerifyRequest(BaseModel):
    token: str

class QRVerifyResponse(BaseModel):
    verification_required: bool
    verification_id: str

class QRPinRequest(BaseModel):
    verification_id: str
    pin: str # 4 digits

class CardSetupRequest(BaseModel):
    pin: str

class CardSetupResponse(BaseModel):
    raw_token: str

class CardReplaceRequest(BaseModel):
    new_pin: str

class CardStatusResponse(BaseModel):
    has_card: bool
    status: Optional[CardStatus] = None
    issued_at: Optional[datetime] = None
    raw_token: Optional[str] = None

class CardChangePinRequest(BaseModel):
    current_pin: str
    new_pin: str
