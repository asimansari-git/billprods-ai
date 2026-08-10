import uuid
import threading
from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.security import get_password_hash, verify_password, create_access_token
from app.models.user import User
from app.schemas.user import UserCreate, UserLogin, UserResponse, Token, AuthEmailRequest, PasswordResetConfirm, PasswordChange
from app.services.auth_service import register_user, authenticate_user
from app.services.email_service import send_verification_email, send_password_reset_email

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    return register_user(db, user_data)

@router.post("/login", response_model=Token)
def login(user_data: UserLogin, db: Session = Depends(get_db)):
    return authenticate_user(db, user_data)

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    modified_user = current_user
    modified_user.token_balance = int(modified_user.token_balance / settings.TOKEN_TO_CREDIT_RATIO)
    return modified_user

@router.post("/verify")
def verify_email(token: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.verification_token == token).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification token"
        )
        
    user.is_verified = True
    user.verification_token = None
    db.commit()
    
    access_token_expires = timedelta(minutes=int(settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    access_token = create_access_token(
        data={"sub": user.email},
        expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer", "message": "Email verified successfully"}

@router.post("/resend-verification")
def resend_verification(request: AuthEmailRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == request.email).first()
    if not user or user.is_verified:
        return {"message": "If your email is registered and unverified, a new link has been sent."}
        
    user.verification_token = str(uuid.uuid4())
    db.commit()
    
    verification_link = f"{settings.FRONTEND_URL}/verify?token={user.verification_token}"
    email_thread = threading.Thread(target=send_verification_email, args=(user.email, verification_link))
    email_thread.start()
    
    return {"message": "If your email is registered and unverified, a new link has been sent."}

@router.post("/forgot-password")
def forgot_password(request: AuthEmailRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == request.email).first()
    if not user:
        return {"message": "If this email is registered, you will receive password reset instructions."}
        
    user.verification_token = str(uuid.uuid4())
    db.commit()
    
    reset_link = f"{settings.FRONTEND_URL}/reset-password?token={user.verification_token}"
    email_thread = threading.Thread(target=send_password_reset_email, args=(user.email, reset_link))
    email_thread.start()
    
    return {"message": "If this email is registered, you will receive password reset instructions."}

@router.post("/reset-password")
def reset_password(request: PasswordResetConfirm, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.verification_token == request.token).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token"
        )
        
    user.hashed_password = get_password_hash(request.new_password)
    user.verification_token = None
    db.commit()
    
    return {"message": "Password has been successfully changed."}

@router.post("/change-password")
def change_password(request: PasswordChange, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not verify_password(request.old_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect old password"
        )
        
    current_user.hashed_password = get_password_hash(request.new_password)
    db.commit()
    
    return {"message": "Password changed successfully."}
