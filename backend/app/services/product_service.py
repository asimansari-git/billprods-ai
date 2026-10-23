from sqlalchemy.orm import Session
from typing import List, Optional
from app.models.user import User
from app.models.product import Product
from app.models.bill import BillProduct, Bill
from app.schemas.product import ProductCategoryUpdate

def get_user_products_with_history(db: Session, current_user: User, cursor: Optional[int] = None, limit: int = 100):
    query = db.query(Product).join(BillProduct).join(Bill).filter(
        Bill.user_id == current_user.id
    )
    if cursor:
        query = query.filter(Product.id > cursor)
    
    products = query.order_by(Product.id).distinct().limit(limit).all()
    if not products:
        return []

    product_ids = [p.id for p in products]
    history_records = db.query(BillProduct).join(Bill).filter(
        BillProduct.product_id.in_(product_ids),
        Bill.user_id == current_user.id
    ).order_by(BillProduct.date.desc()).all()

    history_map = {}
    for record in history_records:
        record.price = record.real_price
        record.merchant_name = record.bill.merchant_name if record.bill else None
        if record.product_id not in history_map:
            history_map[record.product_id] = []
        history_map[record.product_id].append(record)

    for product in products:
        product.history = history_map.get(product.id, [])
        
    return products
