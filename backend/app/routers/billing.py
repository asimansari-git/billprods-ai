from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.services.billing_service import redeem_coupon_code

router = APIRouter(prefix="/api/billing", tags=["Billing"])

class RedeemRequest(BaseModel):
    code: str

@router.post("/redeem")
def redeem_coupon(req: RedeemRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return redeem_coupon_code(db, current_user, req.code)
