from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import timedelta, datetime

from database import get_db
from models import User
from schemas import UserCreate, UserLogin, UserResponse, Token, AuthEmailRequest, PasswordResetConfirm, PasswordChange
from auth import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_user,
    ACCESS_TOKEN_EXPIRE_MINUTES
)
import uuid
from email_utils import send_verification_email, send_password_reset_email
import threading
from config import settings

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """Register a new user."""
    # Check if user already exists
    print("REGISTER")
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create verification token
    verification_token = str(uuid.uuid4())

    # Create new user
    hashed_password = get_password_hash(user_data.password)
    new_user = User(
        email=user_data.email,
        hashed_password=hashed_password,
        is_verified=False,
        verification_token=verification_token,
        subscription_end_date=datetime.utcnow() + timedelta(days=7)
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Send verification email in background thread to not block the request
    verification_link = f"{settings.FRONTEND_URL}/verify?token={verification_token}"
    email_thread = threading.Thread(target=send_verification_email, args=(new_user.email, verification_link))
    email_thread.start()
    
    return new_user

@router.post("/login", response_model=Token)
def login(user_data: UserLogin, db: Session = Depends(get_db)):
    """Login and receive JWT token."""
    # Find user
    user = db.query(User).filter(User.email == user_data.email).first()
    if not user or not verify_password(user_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email not verified. Please check your inbox for the verification link.",
        )
    
    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email},
        expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Get current user information."""
    modified_user = current_user
    modified_user.token_balance = int(modified_user.token_balance / settings.TOKEN_TO_CREDIT_RATIO)
    return modified_user

@router.post("/verify")
def verify_email(token: str, db: Session = Depends(get_db)):
    """Verify a user's email using a token."""
    user = db.query(User).filter(User.verification_token == token).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification token"
        )
        
    # Mark user as verified and explicitly invalidate the token by nullifying it!
    user.is_verified = True
    user.verification_token = None
    
    db.commit()
    
    # Auto login on verification by generating a token right away
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email},
        expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer", "message": "Email verified successfully"}

@router.post("/resend-verification")
def resend_verification(request: AuthEmailRequest, db: Session = Depends(get_db)):
    """Resend verification email to a user."""
    user = db.query(User).filter(User.email == request.email).first()
    
    # Don't reveal if user exists or not for security, unless they are trying to log in
    if not user or user.is_verified:
        return {"message": "If your email is registered and unverified, a new link has been sent."}
        
    # Generate new token
    user.verification_token = str(uuid.uuid4())
    db.commit()
    
    # Send email in background
    verification_link = f"{settings.FRONTEND_URL}/verify?token={user.verification_token}"
    email_thread = threading.Thread(target=send_verification_email, args=(user.email, verification_link))
    email_thread.start()
    
    return {"message": "If your email is registered and unverified, a new link has been sent."}

@router.post("/forgot-password")
def forgot_password(request: AuthEmailRequest, db: Session = Depends(get_db)):
    """Initiate password reset flow."""
    user = db.query(User).filter(User.email == request.email).first()
    
    if not user:
        return {"message": "If this email is registered, you will receive password reset instructions."}
        
    # We are reusing the verification_token column for password resets as per the design plan
    user.verification_token = str(uuid.uuid4())
    db.commit()
    
    reset_link = f"{settings.FRONTEND_URL}/reset-password?token={user.verification_token}"
    email_thread = threading.Thread(target=send_password_reset_email, args=(user.email, reset_link))
    email_thread.start()
    
    return {"message": "If this email is registered, you will receive password reset instructions."}

@router.post("/reset-password")
def reset_password(request: PasswordResetConfirm, db: Session = Depends(get_db)):
    """Complete password reset flow."""
    # Find user by the token stored in verification_token
    user = db.query(User).filter(User.verification_token == request.token).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token"
        )
        
    # Update password and clear token
    user.hashed_password = get_password_hash(request.new_password)
    user.verification_token = None
    db.commit()
    
    return {"message": "Password has been successfully changed."}

@router.post("/change-password")
def change_password(request: PasswordChange, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Change password for an authenticated user."""
    if not verify_password(request.old_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect old password"
        )
        
    current_user.hashed_password = get_password_hash(request.new_password)
    db.commit()
    
    return {"message": "Password changed successfully."}

