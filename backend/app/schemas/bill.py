from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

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

class BillImportItem(BillBase):
    original_id: Optional[int] = None
    products: Optional[List[BillProductCreate]] = []

class ImportSummaryResponse(BaseModel):
    total_received: int
    imported: int
    skipped: int
    errors: int
    message: str

