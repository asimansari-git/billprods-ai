from models import ProductCategory, Product, User
from sqlalchemy.orm import Session
from sqlalchemy import or_, func

def update_product_category(new_category: ProductCategory, db: Session, current_user: User):
    if not new_category.keywords:
        return

    conditions = [
        func.lower(Product.name).like(f"%{kw.keyword.lower()}%")
        for kw in new_category.keywords
    ]
    
    # Combine conditions with OR (match ANY keyword)
    products = db.query(Product).filter(
        Product.user_id == current_user.id,
        or_(*conditions) 
    ).all()
    
    if products:
        # Option 1: ORM Loop (Safe, triggers events)
        for p in products:
            p.category_id = new_category.id
        
        db.commit()