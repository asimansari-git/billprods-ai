from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class ProductBase(BaseModel):
    name: str
    code: Optional[str] = None
    category_id: Optional[int] = None

class CategoryKeywordBase(BaseModel):
    keyword: str

class CategoryKeywordCreate(CategoryKeywordBase):
    pass

class CategoryKeywordResponse(CategoryKeywordBase):
    id: int
    category_id: int

    class Config:
        from_attributes = True

class ProductCategoryBase(BaseModel):
    name: str
    color: Optional[str] = "#3B82F6"

class ProductCategoryCreate(ProductCategoryBase):
    keywords: Optional[List[str]] = []

class ProductCategoryUpdate(BaseModel):
    name: Optional[str] = None
    color: Optional[str] = None

class ProductCategoryResponse(ProductCategoryBase):
    id: int
    user_id: int
    created_at: datetime
    keywords: List[CategoryKeywordResponse] = []

    class Config:
        from_attributes = True

class ProductCreate(ProductBase):
    pass

class ProductResponse(ProductBase):
    id: int
    total_quantity: int

    class Config:
        from_attributes = True

class ProductHistory(BaseModel):
    id: int
    bill_id: int
    date: str
    price: float
    quantity: int
    decimals: int = 0
    merchant_name: Optional[str] = None

    class Config:
        from_attributes = True

class ProductWithHistoryResponse(ProductResponse):
    history: List[ProductHistory] = []
