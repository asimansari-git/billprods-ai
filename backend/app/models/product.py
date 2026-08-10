from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base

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

    # Relationships
    user = relationship("User", back_populates="products")
    category = relationship("ProductCategory", back_populates="products")
    bill_products = relationship("BillProduct", back_populates="product")
