from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_verified = Column(Boolean, default=False)
    verification_token = Column(String, nullable=True, index=True)
    tier = Column(String, default="free")
    token_balance = Column(Integer, default=10000)
    subscription_end_date = Column(DateTime, nullable=True) # Will be set on registration
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    bills = relationship("Bill", back_populates="owner", cascade="all, delete-orphan")
    products = relationship("Product", back_populates="user", cascade="all, delete-orphan")
    product_categories = relationship("ProductCategory", back_populates="user", cascade="all, delete-orphan")
    coupons = relationship("Coupon", back_populates="used_by")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")

class Coupon(Base):
    __tablename__ = "coupons"
    
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, index=True, nullable=False)
    price = Column(Float, default=0.0) # For tracking revenue
    tokens_granted = Column(Integer, default=0)
    valid_days_granted = Column(Integer, default=30)
    is_used = Column(Boolean, default=False)
    used_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    used_at = Column(DateTime, nullable=True)
    
    # Relationship
    used_by = relationship("User", back_populates="coupons")
