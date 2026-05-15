from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime

# User Schemas
class UserCreate(BaseModel):
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class AuthEmailRequest(BaseModel):
    email: EmailStr

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str

class PasswordChange(BaseModel):
    old_password: str
    new_password: str

class UserResponse(BaseModel):
    id: int
    email: str
    is_verified: bool
    tier: str
    token_balance: int
    subscription_end_date: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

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

class BillProductCreate(BaseModel):
    name: str
    code: Optional[str] = None
    price: float
    quantity: int = 1
    decimals: Optional[int] = 0
    category_id: Optional[int] = None

class BillProductResponse(BaseModel):
    id: int
    product_id: int
    name: str
    code: Optional[str] = None
    price: float
    quantity: int
    date: str
    decimals: int = 0

    class Config:
        from_attributes = True

class ProductHistory(BaseModel):
    id: int
    bill_id: int
    date: str
    price: float
    quantity: int
    decimals: int = 0

    class Config:
        from_attributes = True

class ProductWithHistoryResponse(ProductResponse):
    history: List[ProductHistory] = []

# Bill Schemas
class BillBase(BaseModel):
    merchant_name: str
    date: str
    total_amount: float
    currency: str = "₹"
    category: str
    description: Optional[str] = None
    image_data: Optional[str] = None
    decimals: Optional[int] = 0
    mime_type: Optional[str] = None

class BillCreate(BillBase):
    products: Optional[List[BillProductCreate]] = []

class BillUpdate(BaseModel):
    merchant_name: Optional[str] = None
    date: Optional[str] = None
    total_amount: Optional[float] = None
    currency: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    image_data: Optional[str] = None
    products: Optional[List[BillProductCreate]] = None
    decimals: Optional[int] = None
    mime_type: Optional[str] = None

class BillResponse(BillBase):
    id: int
    user_id: int
    created_at: datetime
    products: List[BillProductResponse] = []

    class Config:
        from_attributes = True

class BillListResponse(BillBase):
    id: int
    user_id: int
    created_at: datetime
    product_count: int = 0

    class Config:
        from_attributes = True

class DashboardResponse(BaseModel):
    recent_bills: List[BillListResponse]
    recent_products: List[BillProductResponse]

# AI Schemas
class BillScanRequest(BaseModel):
    image_data: str
    mime_type: str = "image/jpeg"

class FileScanData(BaseModel):
    filename: str
    image_data: str
    mime_type: str = "image/jpeg"

class BatchBillScanRequest(BaseModel):
    files: List[FileScanData]

class ChatMessageRequest(BaseModel):
    message: str
    history: Optional[List[dict]] = []

class ChatMessageResponse(BaseModel):
    response: str


class CouponCreateRequest(BaseModel):
    price: float
    tokens: int
    days: int
    count: int = 1


class CouponCreateResponse(BaseModel):
    generated: int
    codes: list[str]