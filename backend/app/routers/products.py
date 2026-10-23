from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.product import Product
from app.models.bill import BillProduct, Bill
from app.schemas.product import ProductWithHistoryResponse
from app.services.product_service import get_user_products_with_history

router = APIRouter(prefix="/api/products", tags=["Products"])

class ProductUpdate(BaseModel):
    category_id: Optional[int] = None
    name: Optional[str] = None
    code: Optional[str] = None

@router.get("", response_model=List[ProductWithHistoryResponse])
def get_products(
    cursor: Optional[int] = None,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_user_products_with_history(db, current_user, cursor=cursor, limit=limit)

@router.put("/{product_id}", response_model=ProductWithHistoryResponse)
def update_product(
    product_id: int,
    product_update: ProductUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.id == product_id, Product.user_id == current_user.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
        
    if product_update.category_id is not None:
        if product_update.category_id == 0:
            product.category_id = None
        else:
            product.category_id = product_update.category_id
            
    if product_update.name is not None:
        product.name = product_update.name
    if product_update.code is not None:
        product.code = product_update.code
        
    db.commit()
    db.refresh(product)
    
    history_records = db.query(BillProduct).join(Bill).filter(
        BillProduct.product_id == product.id,
        Bill.user_id == current_user.id
    ).order_by(BillProduct.date.desc()).all()
    
    for r in history_records:
        r.price = r.real_price
        r.merchant_name = r.bill.merchant_name if r.bill else None
        
    product.history = history_records
    return product
