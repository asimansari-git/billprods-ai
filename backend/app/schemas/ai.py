from pydantic import BaseModel, Field
from typing import Optional, List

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
