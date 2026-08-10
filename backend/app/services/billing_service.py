from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from fastapi import HTTPException, status
from app.models.user import User, Coupon

def deduct_tokens(db: Session, user_id: int, tokens_used: int):
    """Background task to deduct tokens from a user."""
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if user:
            user.token_balance = max(0, user.token_balance - tokens_used)
            db.commit()
    except Exception as e:
        print(f"Error deducting tokens: {str(e)}")

def redeem_coupon_code(db: Session, current_user: User, code: str) -> dict:
    clean_code = code.strip()
    coupon = db.query(Coupon).filter(Coupon.code == clean_code).first()
    
    if not coupon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid coupon code.")
        
    if coupon.is_used:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This coupon has already been redeemed.")
        
    now = datetime.utcnow()
    coupon.is_used = True
    coupon.used_by_id = current_user.id
    coupon.used_at = now
    
    if current_user.tier == "free":
        current_user.token_balance = coupon.tokens_granted
        current_user.tier = "paid"
    else:
        current_user.token_balance += coupon.tokens_granted
        
    current_end_date = current_user.subscription_end_date or now
    if current_end_date < now:
        current_user.subscription_end_date = now + timedelta(days=coupon.valid_days_granted)
    else:
        current_user.subscription_end_date = current_end_date + timedelta(days=coupon.valid_days_granted)
        
    db.commit()
    return {
        "message": "Coupon redeemed successfully",
        "new_tier": current_user.tier,
        "token_balance": current_user.token_balance,
        "subscription_end_date": current_user.subscription_end_date
    }
