from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from database import get_db
from models import User, Product, BillProduct, Bill
from schemas import ProductWithHistoryResponse
from auth import get_current_user

router = APIRouter(prefix="/api/products", tags=["Products"])

@router.get("", response_model=List[ProductWithHistoryResponse])
def get_products(
    cursor: Optional[int] = None, # Replaces 'skip'
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # 1. Base Query for Products
    # Filter products belonging to user's bills
    query = db.query(Product).join(BillProduct).join(Bill).filter(
        Bill.user_id == current_user.id
    )
    
    # 2. Cursor Pagination Logic
    if cursor:
        query = query.filter(Product.id > cursor)
    
    # Order by ID to ensure consistent cursor movement
    query = query.order_by(Product.id).distinct().limit(limit)
    
    products = query.all()
    
    if not products:
        return []

    # 3. Solve N+1: Batch Fetch History
    # Collect all product IDs from the fetched list
    product_ids = [p.id for p in products]
    
    # Fetch ALL history for THESE products in ONE query
    # Instead of looping, we filter by product_id IN (...)
    history_records = db.query(BillProduct).join(Bill).filter(
        BillProduct.product_id.in_(product_ids),
        Bill.user_id == current_user.id
    ).order_by(BillProduct.date.desc()).all()
    
    # 4. Map History to Products in Python (Fast)
    # Create a dictionary: { product_id: [list of history] }
    history_map = {}
    for record in history_records:
        record.price = record.real_price
        if record.product_id not in history_map:
            history_map[record.product_id] = []
        history_map[record.product_id].append(record)
        
    # Assign history to product objects
    
    for product in products:
        product.history = history_map.get(product.id, [])
        
    return products
