from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from fastapi import HTTPException, status

from app.models.user import User
from app.models.bill import Bill, BillProduct
from app.models.product import Product
from app.schemas.bill import BillCreate, BillUpdate

def get_user_bills(db: Session, current_user: User, cursor: Optional[int] = None, limit: int = 20) -> List[dict]:
    query = db.query(
        Bill, 
        func.count(BillProduct.id).label('product_count')
    ).outerjoin(BillProduct, Bill.id == BillProduct.bill_id) \
     .filter(Bill.user_id == current_user.id) \
     .group_by(Bill.id)
    
    if cursor:
        query = query.filter(Bill.id < cursor)
        
    results = query.order_by(Bill.id.desc()).limit(limit).all()
    
    return [
        {
            "id": bill.id,
            "user_id": bill.user_id,
            "merchant_name": bill.merchant_name,
            "date": bill.date,
            "total_amount": bill.real_total_amount,
            "currency": bill.currency,
            "category": bill.category,
            "description": bill.description,
            "created_at": bill.created_at,
            "product_count": count
        }
        for bill, count in results
    ]

def create_bill_for_user(db: Session, current_user: User, bill_data: BillCreate) -> dict:
    new_bill = Bill(
        user_id=current_user.id,
        merchant_name=bill_data.merchant_name,
        date=bill_data.date,
        total_amount=bill_data.total_amount,
        currency=bill_data.currency,
        category=bill_data.category,
        description=bill_data.description,
        image_data=bill_data.image_data,
        decimals=bill_data.decimals,
        mime_type=bill_data.mime_type
    )
    
    try:
        db.add(new_bill)
        db.flush()
    
        if hasattr(bill_data, 'products') and bill_data.products:
            for p in bill_data.products:
                existing_prod = db.query(Product).filter(
                    Product.user_id == current_user.id,
                    Product.name == p.name, 
                    Product.code == p.code
                ).first()
                if existing_prod:
                    existing_prod.total_quantity += p.quantity
                    if hasattr(p, 'category_id') and p.category_id:
                        existing_prod.category_id = p.category_id
                    prod_id = existing_prod.id
                else:
                    new_prod = Product(
                        user_id=current_user.id,
                        name=p.name, 
                        code=p.code, 
                        total_quantity=p.quantity,
                        category_id=getattr(p, 'category_id', None)
                    )
                    db.add(new_prod)
                    db.flush()
                    prod_id = new_prod.id
            
                bp = BillProduct(
                    bill_id=new_bill.id,
                    product_id=prod_id,
                    date=new_bill.date,
                    price=p.price,
                    quantity=p.quantity,
                    decimals=p.decimals
                )
                db.add(bp)
                db.flush()
            
        db.commit()
        db.refresh(new_bill)
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )
    
    return {
        "id": new_bill.id,
        "user_id": new_bill.user_id,
        "merchant_name": new_bill.merchant_name,
        "date": new_bill.date,
        "total_amount": new_bill.real_total_amount,
        "currency": new_bill.currency,
        "category": new_bill.category,
        "description": new_bill.description,
        "image_data": new_bill.image_data,
        "created_at": new_bill.created_at,
        "products": [
            {
                "id": bp.id,
                "product_id": bp.product_id,
                "name": bp.product.name if bp.product else "Unknown",
                "code": bp.product.code if bp.product else None,
                "price": bp.real_price,
                "quantity": bp.quantity,
                "date": bp.date,
                "decimals": bp.decimals
            }
            for bp in new_bill.products
        ],
        "decimals": new_bill.decimals,
        "mime_type": new_bill.mime_type
    }

def get_dashboard_data_for_user(db: Session, current_user: User) -> dict:
    recent_bills_results = db.query(
        Bill, 
        func.count(BillProduct.id).label('product_count')
    ).outerjoin(BillProduct, Bill.id == BillProduct.bill_id) \
     .filter(Bill.user_id == current_user.id) \
     .group_by(Bill.id) \
     .order_by(Bill.date.desc()) \
     .limit(3).all()
    
    recent_bps = db.query(BillProduct).join(Bill).filter(
        Bill.user_id == current_user.id
    ).order_by(BillProduct.date.desc(), BillProduct.id.desc()).limit(5).all()
    
    mapped_bills = [
        {
            "id": bill.id,
            "user_id": bill.user_id,
            "merchant_name": bill.merchant_name,
            "date": bill.date,
            "total_amount": bill.real_total_amount,
            "currency": bill.currency,
            "category": bill.category,
            "description": bill.description,
            "created_at": bill.created_at,
            "product_count": count
        }
        for bill, count in recent_bills_results
    ]
    
    mapped_products = [
        {
            "id": bp.id,
            "product_id": bp.product_id,
            "name": bp.product.name if bp.product else "Unknown",
            "code": bp.product.code if bp.product else None,
            "price": bp.real_price,
            "quantity": bp.quantity,
            "date": bp.date,
            "decimals": bp.decimals
        }
        for bp in recent_bps
    ]
    
    return {
        "recent_bills": mapped_bills,
        "recent_products": mapped_products
    }

def get_stats_for_user(db: Session, current_user: User) -> dict:
    bills = db.query(Bill).filter(Bill.user_id == current_user.id).all()
    total_spent = sum(bill.real_total_amount for bill in bills)
    
    category_totals = {}
    total_items = 0
    unique_product_names = set()
    
    for bill in bills:
        if bill.category not in category_totals:
            category_totals[bill.category] = 0
        category_totals[bill.category] += bill.real_total_amount
        
        for bp in bill.products:
            total_items += bp.quantity
            if bp.product:
                unique_product_names.add(bp.product.name)
    
    return {
        "total_spent": total_spent,
        "total_bills": len(bills),
        "total_items": total_items,
        "unique_items": len(unique_product_names),
        "category_breakdown": category_totals
    }
