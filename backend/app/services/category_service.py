from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from app.models.product import ProductCategory, Product
from app.models.user import User

def update_product_category(new_category: ProductCategory, db: Session, current_user: User):
    if not new_category.keywords:
        return

    conditions = [
        func.lower(Product.name).like(f"%{kw.keyword.lower()}%")
        for kw in new_category.keywords
    ]
    
    products = db.query(Product).filter(
        Product.user_id == current_user.id,
        or_(*conditions) 
    ).all()
    
    if products:
        for p in products:
            p.category_id = new_category.id
        
        db.commit()
