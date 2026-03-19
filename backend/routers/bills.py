from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from database import get_db
from models import User, Bill, Product, BillProduct
from schemas import BillCreate, BillUpdate, BillResponse, DashboardResponse
from auth import get_current_user

router = APIRouter(prefix="/api/bills", tags=["Bills"])

@router.get("", response_model=List[BillResponse])
def get_bills(
    cursor: Optional[int] = None,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all bills for the current user using cursor pagination."""
    query = db.query(Bill).filter(Bill.user_id == current_user.id)
    
    if cursor:
        query = query.filter(Bill.id < cursor)
        
    bills = query.order_by(Bill.id.desc()).limit(limit).all()
    
    # Manually format response to include product names/codes from relationship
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
            "image_data": bill.image_data,
            "created_at": bill.created_at,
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
                for bp in bill.products
            ],
            "decimals": bill.decimals,
            "mime_type": bill.mime_type
        }
        for bill in bills
    ]

@router.post("", response_model=BillResponse, status_code=status.HTTP_201_CREATED)
def create_bill(
    bill_data: BillCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new bill."""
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
        print(f"Bill created: {new_bill.id}")
    
        if hasattr(bill_data, 'products') and bill_data.products:
            for p in bill_data.products:
                # Check for existing product
                existing_prod = db.query(Product).filter(
                    Product.user_id == current_user.id,
                    Product.name == p.name, 
                    Product.code == p.code
                ).first()
                if existing_prod:
                    print(f"Existing product: {existing_prod.id}")
                    existing_prod.total_quantity += p.quantity
                    prod_id = existing_prod.id
                else:
                    new_prod = Product(
                        user_id=current_user.id,
                        name=p.name, 
                        code=p.code, 
                        total_quantity=p.quantity
                    )
                    db.add(new_prod)
                    db.flush() # get new product id
                    prod_id = new_prod.id
                    print(f"New product created: {new_prod.id}")
            
                bp = BillProduct(bill_id=new_bill.id, product_id=prod_id, date=new_bill.date, price=p.price, quantity=p.quantity, decimals=p.decimals)
                db.add(bp)
                db.flush()
                print(f"Bill products created: {bp.id}")
            
        db.commit()
        db.refresh(new_bill)
    except Exception as e:
        print(f"Error creating bill: {e}")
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

@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get optimized dashboard data."""
    # We query the 3 most recent bills
    recent_bills = db.query(Bill).filter(Bill.user_id == current_user.id).order_by(Bill.date.desc()).limit(3).all()
    
    # Extract only the 5 most recent products globally for this user (not strictly tied to the 3 bills, but usually overlap)
    # The most accurate way is to query BillProduct ordered by date
    recent_bps = db.query(BillProduct).join(Bill).filter(Bill.user_id == current_user.id).order_by(BillProduct.date.desc(), BillProduct.id.desc()).limit(5).all()
    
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
            "image_data": bill.image_data,
            "created_at": bill.created_at,
            "decimals": bill.decimals,
            "mime_type": bill.mime_type,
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
                for bp in bill.products
            ]
        }
        for bill in recent_bills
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


@router.get("/{bill_id}", response_model=BillResponse)
def get_bill(
    bill_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific bill by ID."""
    bill = db.query(Bill).filter(
        Bill.id == bill_id,
        Bill.user_id == current_user.id
    ).first()
    
    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found"
        )
    
    return {
        "id": bill.id,
        "user_id": bill.user_id,
        "merchant_name": bill.merchant_name,
        "date": bill.date,
        "total_amount": bill.real_total_amount,
        "currency": bill.currency,
        "category": bill.category,
        "description": bill.description,
        "image_data": bill.image_data,
        "created_at": bill.created_at,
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
            for bp in bill.products
        ],
        "decimals": bill.decimals,
        "mime_type": bill.mime_type
    }

@router.put("/{bill_id}", response_model=BillResponse)
def update_bill(
    bill_id: int,
    bill_data: BillUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a bill."""
    bill = db.query(Bill).filter(
        Bill.id == bill_id,
        Bill.user_id == current_user.id
    ).first()
    
    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found"
        )
    
    # Update fields
    update_data = bill_data.model_dump(exclude_unset=True)
    products_data = update_data.pop("products", None)

    for key, value in update_data.items():
        setattr(bill, key, value)
    
    if products_data is not None:
        # Subtract old quantities
        existing_bps = db.query(BillProduct).filter(BillProduct.bill_id == bill_id).all()
        for ebp in existing_bps:
            ep = db.query(Product).filter(Product.id == ebp.product_id).first()
            if ep:
                ep.total_quantity -= ebp.quantity
        db.query(BillProduct).filter(BillProduct.bill_id == bill_id).delete()
        
        for p_data in products_data:
            existing_prod = db.query(Product).filter(
                Product.user_id == current_user.id,
                Product.name == p_data['name'], 
                Product.code == p_data.get('code')
            ).first()
            if existing_prod:
                existing_prod.total_quantity += p_data.get('quantity', 1)
                prod_id = existing_prod.id
            else:
                new_prod = Product(
                    user_id=current_user.id,
                    name=p_data['name'], 
                    code=p_data.get('code'), 
                    total_quantity=p_data.get('quantity', 1)
                )
                db.add(new_prod)
                db.flush()
                prod_id = new_prod.id
            
            bp = BillProduct(bill_id=bill_id, product_id=prod_id, date=bill.date, price=p_data['price'], quantity=p_data.get('quantity', 1), decimals=p_data.get('decimals', 0))
            db.add(bp)
            
    db.commit()
    db.refresh(bill)
    
    return {
        "id": bill.id,
        "user_id": bill.user_id,
        "merchant_name": bill.merchant_name,
        "date": bill.date,
        "total_amount": bill.real_total_amount,
        "currency": bill.currency,
        "category": bill.category,
        "description": bill.description,
        "image_data": bill.image_data,
        "created_at": bill.created_at,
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
            for bp in bill.products
        ],
        "decimals": bill.decimals,
        "mime_type": bill.mime_type
    }

@router.delete("/{bill_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bill(
    bill_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a bill."""
    bill = db.query(Bill).filter(
        Bill.id == bill_id,
        Bill.user_id == current_user.id
    ).first()
    
    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found"
        )
    
    existing_bps = db.query(BillProduct).filter(BillProduct.bill_id == bill_id).all()
    for ebp in existing_bps:
        ep = db.query(Product).filter(Product.id == ebp.product_id).first()
        if ep:
            ep.total_quantity -= ebp.quantity
            
    db.delete(bill)
    db.commit()
    
    return None

@router.get("/stats/summary")
def get_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get spending statistics for the current user."""
    bills = db.query(Bill).filter(Bill.user_id == current_user.id).all()
    
    total_spent = sum(bill.real_total_amount for bill in bills)
    
    # Category breakdown
    category_totals = {}
    total_items = 0
    unique_product_names = set()
    
    for bill in bills:
        if bill.category not in category_totals:
            category_totals[bill.category] = 0
        category_totals[bill.category] += bill.real_total_amount
        
        # Count products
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