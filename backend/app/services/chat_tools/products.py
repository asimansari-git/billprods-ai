from sqlalchemy.orm import Session

from app.models.bill import Bill, BillProduct
from app.models.product import Product, ProductCategory
from app.services.chat_tools.base import register_tool


@register_tool(
    name="find_products",
    description=(
        "Search the user's product catalog built from all scanned receipts. Filter by product "
        "name and/or category name. Returns matching products with lifetime purchase quantities."
    ),
    parameters={
        "type": "OBJECT",
        "properties": {
            "name": {"type": "STRING", "description": "Product name to search for (partial match)."},
            "category": {"type": "STRING", "description": "Category name to filter by (partial match)."},
            "limit": {"type": "INTEGER", "description": "Max products to return (default 15)."},
        },
    },
)
def find_products(db: Session, user_id: int, name: str = None, category: str = None, limit: int = 15):
    query = db.query(Product).filter(Product.user_id == user_id)
    if name:
        query = query.filter(Product.name.ilike(f"%{name}%"))
    if category:
        query = query.join(ProductCategory, Product.category_id == ProductCategory.id).filter(
            ProductCategory.name.ilike(f"%{category}%")
        )

    products = query.order_by(Product.total_quantity.desc()).limit(limit).all()

    return {
        "matched_count": len(products),
        "products": [
            {
                "product_id": p.id,
                "name": p.name,
                "code": p.code,
                "total_quantity_purchased": p.total_quantity or 0,
                "category": p.category.name if p.category else None,
            }
            for p in products
        ],
    }


@register_tool(
    name="get_product_history",
    description=(
        "Purchase history for a product across all bills: dates, merchants, unit prices and "
        "quantities, most recent first. Useful for 'when did I last buy X', 'how often do I buy "
        "X' and price comparisons over time."
    ),
    parameters={
        "type": "OBJECT",
        "properties": {
            "product_name": {"type": "STRING", "description": "Product name to look up (partial match)."},
            "limit": {"type": "INTEGER", "description": "Max purchase records to return (default 20)."},
        },
        "required": ["product_name"],
    },
)
def get_product_history(db: Session, user_id: int, product_name: str, limit: int = 20):
    products = (
        db.query(Product.id, Product.name)
        .filter(Product.user_id == user_id, Product.name.ilike(f"%{product_name}%"))
        .all()
    )
    if not products:
        return {"error": f"No product matching '{product_name}' was found for this user."}

    id_to_name = {p.id: p.name for p in products}
    rows = (
        db.query(
            BillProduct.product_id,
            BillProduct.date,
            BillProduct.price,
            BillProduct.quantity,
            Bill.merchant_name,
            Bill.currency,
        )
        .join(Bill, BillProduct.bill_id == Bill.id)
        .filter(BillProduct.product_id.in_(id_to_name.keys()), Bill.user_id == user_id)
        .order_by(BillProduct.date.desc(), BillProduct.id.desc())
        .limit(limit)
        .all()
    )

    return {
        "matched_products": [p.name for p in products],
        "purchase_count": len(rows),
        "purchases": [
            {
                "product": id_to_name[row.product_id],
                "date": row.date,
                "merchant_name": row.merchant_name,
                "unit_price": round(row.price, 2),
                "quantity": row.quantity,
                "currency": row.currency,
            }
            for row in rows
        ],
    }
