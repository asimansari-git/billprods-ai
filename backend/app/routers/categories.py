from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.product import ProductCategory, CategoryKeyword
from app.schemas.product import (
    ProductCategoryCreate, ProductCategoryResponse, ProductCategoryUpdate,
    CategoryKeywordCreate, CategoryKeywordResponse
)
from app.services.category_service import update_product_category

router = APIRouter(prefix="/api/categories", tags=["Categories"])

@router.get("/", response_model=List[ProductCategoryResponse])
def get_categories(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    categories = db.query(ProductCategory).filter(ProductCategory.user_id == current_user.id).all()
    return categories

@router.post("/", response_model=ProductCategoryResponse)
def create_category(category_in: ProductCategoryCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    existing_category = db.query(ProductCategory).filter(
        ProductCategory.user_id == current_user.id,
        func.lower(ProductCategory.name) == func.lower(category_in.name)
    ).first()

    if existing_category:
        if category_in.color:
            existing_category.color = category_in.color
        
        if category_in.keywords:
            existing_keywords = {kw.keyword.lower() for kw in existing_category.keywords}
            for keyword_str in category_in.keywords:
                if keyword_str.lower() not in existing_keywords:
                    new_kw = CategoryKeyword(category_id=existing_category.id, keyword=keyword_str)
                    db.add(new_kw)
                    existing_keywords.add(keyword_str.lower())
        db.commit()
        db.refresh(existing_category)
        update_product_category(existing_category, db, current_user)
        return existing_category
    else:
        new_category = ProductCategory(
            user_id=current_user.id,
            name=category_in.name,
            color=category_in.color
        )
        db.add(new_category)
        db.commit()
        db.refresh(new_category)

        if category_in.keywords:
            for keyword_str in category_in.keywords:
                new_kw = CategoryKeyword(category_id=new_category.id, keyword=keyword_str)
                db.add(new_kw)
            db.commit()
            db.refresh(new_category)
        update_product_category(new_category, db, current_user)
        return new_category

@router.put("/{category_id}", response_model=ProductCategoryResponse)
def update_category(category_id: int, category_in: ProductCategoryUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    category = db.query(ProductCategory).filter(ProductCategory.id == category_id, ProductCategory.user_id == current_user.id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    if category_in.name is not None:
        category.name = category_in.name
    if category_in.color is not None:
        category.color = category_in.color
        
    db.commit()
    db.refresh(category)
    return category

@router.delete("/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    category = db.query(ProductCategory).filter(ProductCategory.id == category_id, ProductCategory.user_id == current_user.id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
        
    db.delete(category)
    db.commit()
    return {"message": "Category deleted successfully"}

@router.post("/{category_id}/keywords", response_model=CategoryKeywordResponse)
def add_keyword(category_id: int, keyword_in: CategoryKeywordCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    category = db.query(ProductCategory).filter(ProductCategory.id == category_id, ProductCategory.user_id == current_user.id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
        
    new_keyword = CategoryKeyword(category_id=category.id, keyword=keyword_in.keyword)
    db.add(new_keyword)
    db.commit()
    db.refresh(new_keyword)
    return new_keyword

@router.delete("/keywords/{keyword_id}")
def delete_keyword(keyword_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    keyword = db.query(CategoryKeyword).join(ProductCategory).filter(
        CategoryKeyword.id == keyword_id, 
        ProductCategory.user_id == current_user.id
    ).first()
    
    if not keyword:
        raise HTTPException(status_code=404, detail="Keyword not found")
        
    db.delete(keyword)
    db.commit()
    return {"message": "Keyword deleted successfully"}
