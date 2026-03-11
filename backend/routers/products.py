from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import User, Product, BillProduct, Bill
from schemas import ProductWithHistoryResponse
from auth import get_current_user

router = APIRouter(prefix="/api/products", tags=["Products"])

@router.get("", response_model=List[ProductWithHistoryResponse])
def get_products(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all unique products that appear on the current user's bills, including price history."""
    
    # We only want products that belong to bills owned by the current user.
    # We join Product -> BillProduct -> Bill -> User to verify ownership.
    products = db.query(Product).join(BillProduct).join(Bill).filter(
        Bill.user_id == current_user.id
    ).distinct().offset(skip).limit(limit).all()
    
    # Manually populate the history from BillProducts for each product
    for product in products:
        # Get history only from bills owned by user
        history_records = db.query(BillProduct).join(Bill).filter(
            BillProduct.product_id == product.id,
            Bill.user_id == current_user.id
        ).order_by(BillProduct.date.desc()).all()
        for bp in history_records:
            bp.price = bp.price * (10 ** bp.decimals)
        # Pydantic schema maps this directly using from_attributes=True when assigned
        product.history = history_records
        
    return products
