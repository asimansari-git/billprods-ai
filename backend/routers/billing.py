from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from database import get_db
from models import User, Coupon
from auth import get_current_user
from pydantic import BaseModel

router = APIRouter(prefix="/api/billing", tags=["Billing"])

class RedeemRequest(BaseModel):
    code: str

@router.post("/redeem")
def redeem_coupon(req: RedeemRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Redeem a coupon code to add tokens and extend subscription."""
    print("IN- REDEEM COUPON")
    # Clean the code just in case
    clean_code = req.code.strip()
    
    coupon = db.query(Coupon).filter(Coupon.code == clean_code).first()
    
    if not coupon:
        raise HTTPException(status_code=404, detail="Invalid coupon code.")
        
    if coupon.is_used:
        raise HTTPException(status_code=400, detail="This coupon has already been redeemed.")
        
    now = datetime.utcnow()
    
    # Update Coupon
    coupon.is_used = True
    coupon.used_by_id = current_user.id
    coupon.used_at = now
    
    # 1. Update Token Balance
    if current_user.tier == "free":
        # Discard the free tokens and set outright
        current_user.token_balance = coupon.tokens_granted
        current_user.tier = "paid"
    else:
        # Accumulate tokens if they're already paid
        current_user.token_balance += coupon.tokens_granted
        
    # 2. Update Subscription Date
    current_end_date = current_user.subscription_end_date or now
    if current_end_date < now:
        # If expired, start adding from today
        current_user.subscription_end_date = now + timedelta(days=coupon.valid_days_granted)
    else:
        # If currently active, stack the days onto the end
        current_user.subscription_end_date = current_end_date + timedelta(days=coupon.valid_days_granted)
        
    db.commit()
    
    return {
        "message": "Coupon redeemed successfully",
        "new_tier": current_user.tier,
        "token_balance": current_user.token_balance,
        "subscription_end_date": current_user.subscription_end_date
    }
