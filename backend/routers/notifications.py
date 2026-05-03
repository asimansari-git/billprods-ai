from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import User, Notification
from auth import get_current_user
from pydantic import BaseModel
from datetime import datetime

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])

class NotificationResponse(BaseModel):
    id: int
    message: str
    type: str
    read: bool
    created_at: datetime

    class Config:
        from_attributes = True

@router.get("/", response_model=List[NotificationResponse])
def get_unread_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Fetch all unread notifications for the current authenticated user.
    """
    notifications = db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.read == False
    ).order_by(Notification.created_at.desc()).all()
    
    return notifications

@router.put("/read")
def mark_notifications_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Mark all unread notifications for the user as read.
    """
    unread_notifications = db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.read == False
    ).all()
    
    for notification in unread_notifications:
        notification.read = True
        
    db.commit()
    return {"status": "success", "marked_read": len(unread_notifications)}
