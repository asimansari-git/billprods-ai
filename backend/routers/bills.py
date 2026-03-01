from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import User, Bill, Product
from schemas import BillCreate, BillUpdate, BillResponse
from auth import get_current_user

router = APIRouter(prefix="/api/bills", tags=["Bills"])

@router.get("", response_model=List[BillResponse])
def get_bills(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all bills for the current user."""
    bills = db.query(Bill).filter(Bill.user_id == current_user.id).order_by(Bill.date.desc()).offset(skip).limit(limit).all()
    return bills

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
        image_data=bill_data.image_data
    )
    
    db.add(new_bill)
    db.commit()
    db.refresh(new_bill)
    
    if hasattr(bill_data, 'products') and bill_data.products:
        for p in bill_data.products:
            new_prod = Product(**p.model_dump(), bill_id=new_bill.id)
            db.add(new_prod)
        db.commit()
        db.refresh(new_bill)
    
    return new_bill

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
    
    return bill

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
        db.query(Product).filter(Product.bill_id == bill_id).delete()
        for p_data in products_data:
            # p_data is a dict here since it came from model_dump
            new_prod = Product(**p_data, bill_id=bill_id)
            db.add(new_prod)
    
    db.commit()
    db.refresh(bill)
    
    return bill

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
    
    total_spent = sum(bill.total_amount for bill in bills)
    
    # Category breakdown
    category_totals = {}
    for bill in bills:
        if bill.category not in category_totals:
            category_totals[bill.category] = 0
        category_totals[bill.category] += bill.total_amount
    
    return {
        "total_spent": total_spent,
        "total_bills": len(bills),
        "category_breakdown": category_totals
    }
