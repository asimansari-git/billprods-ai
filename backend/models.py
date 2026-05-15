from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean, Index, desc, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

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

    # Relationship
    bills = relationship("Bill", back_populates="owner", cascade="all, delete-orphan")
    products = relationship("Product", back_populates="user", cascade="all, delete-orphan")
    product_categories = relationship("ProductCategory", back_populates="user", cascade="all, delete-orphan")
    coupons = relationship("Coupon", back_populates="used_by")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    message = Column(String, nullable=False)
    type = Column(String, default="info")  # success, error, info
    read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationship
    user = relationship("User", back_populates="notifications")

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

class Bill(Base):
    __tablename__ = "bills"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    merchant_name = Column(String, nullable=False)
    date = Column(String, nullable=False)  # Storing as string in YYYY-MM-DD format
    total_amount = Column(Float, nullable=False)
    currency = Column(String, default="$")
    category = Column(String, nullable=False)
    description = Column(String, nullable=True)
    image_data = Column(Text, nullable=True)  # Base64 encoded image
    created_at = Column(DateTime, default=datetime.utcnow)
    decimals = Column(Integer, default=0)
    mime_type = Column(String, nullable=True)

    __table_args__ = (
        Index("idx_bills_user_created", "user_id", desc("created_at")),
        Index("idx_bills_user_date_desc", "user_id", desc("date")),
        Index("idx_bills_user_id_desc", "user_id", desc("id")),
    )

    @property
    def real_total_amount(self) -> int:
        if self.mime_type and self.mime_type.startswith('image/'):
            return int(self.total_amount * (10 ** self.decimals)) if self.total_amount is not None else 0
        return int(self.total_amount) if self.total_amount is not None else 0

    # Relationship
    owner = relationship("User", back_populates="bills")
    products = relationship("BillProduct", back_populates="bill", cascade="all, delete-orphan")

class ProductCategory(Base):
    __tablename__ = "product_categories"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    color = Column(String, default="#3B82F6") # Default blue color
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint('user_id', 'name', name='uq_user_category_name'),
    )

    # Relationships
    user = relationship("User", back_populates="product_categories")
    keywords = relationship("CategoryKeyword", back_populates="category", cascade="all, delete-orphan")
    products = relationship("Product", back_populates="category")

class CategoryKeyword(Base):
    __tablename__ = "category_keywords"

    id = Column(Integer, primary_key=True, index=True)
    category_id = Column(Integer, ForeignKey("product_categories.id"), nullable=False, index=True)
    keyword = Column(String, nullable=False)

    # Relationship
    category = relationship("ProductCategory", back_populates="keywords")

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    category_id = Column(Integer, ForeignKey("product_categories.id"), nullable=True, index=True)
    name = Column(String, nullable=False)
    code = Column(String, nullable=True)
    total_quantity = Column(Integer, default=0)

    # Relationship
    user = relationship("User", back_populates="products")
    category = relationship("ProductCategory", back_populates="products")
    bill_products = relationship("BillProduct", back_populates="product")

class BillProduct(Base):
    __tablename__ = "bill_products"

    id = Column(Integer, primary_key=True, index=True)
    bill_id = Column(Integer, ForeignKey("bills.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    date = Column(String, nullable=False)  # copied from bill
    price = Column(Float, nullable=False)
    quantity = Column(Integer, default=1)
    decimals = Column(Integer, default=0)

    __table_args__ = (
        Index("idx_bill_product_both", "bill_id", "product_id"),
        Index("idx_bill_prod_date_desc", desc("date"), desc("id")),
    )

    @property
    def real_price(self) -> int:
        if self.bill and self.bill.mime_type and self.bill.mime_type.startswith('image/'):
            return int(self.price * (10 ** self.decimals)) if self.price is not None else 0
        return int(self.price) if self.price is not None else 0

    # Relationships
    bill = relationship("Bill", back_populates="products")
    product = relationship("Product", back_populates="bill_products")
