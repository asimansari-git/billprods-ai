from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationship
    bills = relationship("Bill", back_populates="owner", cascade="all, delete-orphan")


class Bill(Base):
    __tablename__ = "bills"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    merchant_name = Column(String, nullable=False)
    date = Column(String, nullable=False)  # Storing as string in YYYY-MM-DD format
    total_amount = Column(Float, nullable=False)
    currency = Column(String, default="$")
    category = Column(String, nullable=False)
    description = Column(String, nullable=True)
    image_data = Column(Text, nullable=True)  # Base64 encoded image
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationship
    owner = relationship("User", back_populates="bills")
    products = relationship("Product", back_populates="bill", cascade="all, delete-orphan")

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    bill_id = Column(Integer, ForeignKey("bills.id"), nullable=False)
    name = Column(String, nullable=False)
    code = Column(String, nullable=True)
    price = Column(Float, nullable=False)
    quantity = Column(Integer, default=1)

    # Relationship
    bill = relationship("Bill", back_populates="products")
