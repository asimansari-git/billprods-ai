from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List
from datetime import datetime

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
    session_id: Optional[int] = None

class ChatMessageResponse(BaseModel):
    response: str
    session_id: Optional[int] = None

class ChatSessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class ChatMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    content: str
    created_at: datetime

class ChatMessagesResponse(BaseModel):
    session_id: int
    messages: List[ChatMessageOut]

class ProductItemSchema(BaseModel):
    name: str = Field(description="Product name")
    code: Optional[str] = Field(description="Product code", default=None)
    price: float = Field(description="Product price")
    quantity: int = Field(description="Product quantity")
    decimals: int = Field(description="Product decimals")

class BillSchema(BaseModel):
    merchant_name: str = Field(description="Merchant name")
    total_amount: float = Field(description="Total amount")
    date: str = Field(description="Date")
    category: str = Field(description="Category")
    description: str = Field(description="Description")
    currency: str = Field(description="Currency in symbol like ₹, $, £")
    products: List[ProductItemSchema] = Field(description="Products")
    decimals: int = Field(description="Bill decimals")
