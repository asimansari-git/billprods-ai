from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.bill import Bill, BillProduct
from app.models.product import Product
from app.schemas.bill import BillCreate, BillUpdate, BillResponse, BillListResponse, DashboardResponse, BillImportItem, ImportSummaryResponse
from app.services.bill_service import get_user_bills, create_bill_for_user, get_dashboard_data_for_user, get_stats_for_user, export_all_bills_for_user, export_bills_csv_for_user, import_bills_for_user

router = APIRouter(prefix="/api/bills", tags=["Bills"])

@router.get("", response_model=List[BillListResponse])
def get_bills(
    cursor: Optional[int] = None,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_user_bills(db, current_user, cursor=cursor, limit=limit)

@router.post("", response_model=BillResponse, status_code=status.HTTP_201_CREATED)
def create_bill(
    bill_data: BillCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return create_bill_for_user(db, current_user, bill_data)

@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_dashboard_data_for_user(db, current_user)

@router.get("/export", response_model=List[BillResponse])
def export_bills(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return export_all_bills_for_user(db, current_user)

@router.get("/export/csv")
def export_bills_csv(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    csv_data = export_bills_csv_for_user(db, current_user)
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={
            "Content-Disposition": 'attachment; filename="billprods_export.csv"'
        }
    )

@router.post("/import", response_model=ImportSummaryResponse)
def import_bills(
    bills_data: List[BillImportItem],
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return import_bills_for_user(db, current_user, bills_data)

@router.get("/{bill_id}", response_model=BillResponse)
def get_bill(
    bill_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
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
    bill = db.query(Bill).filter(
        Bill.id == bill_id,
        Bill.user_id == current_user.id
    ).first()
    
    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found"
        )
    
    update_data = bill_data.model_dump(exclude_unset=True)
    products_data = update_data.pop("products", None)

    for key, value in update_data.items():
        setattr(bill, key, value)
    
    if products_data is not None:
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
                if p_data.get('category_id'):
                    existing_prod.category_id = p_data.get('category_id')
                prod_id = existing_prod.id
            else:
                new_prod = Product(
                    user_id=current_user.id,
                    name=p_data['name'], 
                    code=p_data.get('code'), 
                    total_quantity=p_data.get('quantity', 1),
                    category_id=p_data.get('category_id')
                )
                db.add(new_prod)
                db.flush()
                prod_id = new_prod.id
            
            bp = BillProduct(
                bill_id=bill_id,
                product_id=prod_id,
                date=bill.date,
                price=p_data['price'],
                quantity=p_data.get('quantity', 1),
                decimals=p_data.get('decimals', 0)
            )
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
    return get_stats_for_user(db, current_user)