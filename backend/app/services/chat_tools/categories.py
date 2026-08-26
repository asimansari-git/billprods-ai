from sqlalchemy.orm import Session

from app.models.product import ProductCategory
from app.services.chat_tools.base import register_tool


@register_tool(
    name="get_user_categories",
    description=(
        "List the user's custom product categories and their matching keywords. Use when the "
        "user asks about their categories or how products get classified."
    ),
    parameters={"type": "OBJECT", "properties": {}},
)
def get_user_categories(db: Session, user_id: int):
    categories = (
        db.query(ProductCategory).filter(ProductCategory.user_id == user_id).all()
    )
    return {
        "category_count": len(categories),
        "categories": [
            {
                "id": c.id,
                "name": c.name,
                "keywords": [k.keyword for k in c.keywords],
            }
            for c in categories
        ],
    }
