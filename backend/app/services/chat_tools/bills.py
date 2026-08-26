from sqlalchemy.orm import Session

from app.models.bill import Bill, BillProduct
from app.services.chat_tools.base import register_tool, clean_dict


SEARCH_BILLS_PARAMS = {
    "type": "OBJECT",
    "properties": {
        "merchant": {"type": "STRING", "description": "Merchant or store name to filter by (partial match)."},
        "category": {"type": "STRING", "description": "Bill category to filter by (partial match), e.g. Groceries, Dining."},
        "date_from": {"type": "STRING", "description": "Start date inclusive, format YYYY-MM-DD."},
        "date_to": {"type": "STRING", "description": "End date inclusive, format YYYY-MM-DD."},
        "min_amount": {"type": "NUMBER", "description": "Minimum bill total amount."},
        "max_amount": {"type": "NUMBER", "description": "Maximum bill total amount."},
        "limit": {"type": "INTEGER", "description": "Max bills to return (default 20, most recent first)."},
    },
}


@register_tool(
    name="search_bills",
    description=(
        "Search the current user's purchase bills with optional filters for merchant, category, "
        "date range and amount range. Returns matching bills with their ids so get_bill_details "
        "can be used on them. Most recent first."
    ),
    parameters=SEARCH_BILLS_PARAMS,
)
def search_bills(
    db: Session,
    user_id: int,
    merchant: str = None,
    category: str = None,
    date_from: str = None,
    date_to: str = None,
    min_amount: float = None,
    max_amount: float = None,
    limit: int = 20,
):
    query = db.query(Bill).filter(Bill.user_id == user_id)
    if merchant:
        query = query.filter(Bill.merchant_name.ilike(f"%{merchant}%"))
    if category:
        query = query.filter(Bill.category.ilike(f"%{category}%"))
    if date_from:
        query = query.filter(Bill.date >= date_from)
    if date_to:
        query = query.filter(Bill.date <= date_to)
    if min_amount is not None:
        query = query.filter(Bill.total_amount >= min_amount)
    if max_amount is not None:
        query = query.filter(Bill.total_amount <= max_amount)

    total_matching = query.count()
    bills = query.order_by(Bill.date.desc(), Bill.id.desc()).limit(limit).all()

    return {
        "total_matching_bills": total_matching,
        "returned_count": len(bills),
        "bills": [
            clean_dict(
                {
                    "bill_id": b.id,
                    "merchant_name": b.merchant_name,
                    "date": b.date,
                    "amount": round(b.total_amount, 2),
                    "currency": b.currency,
                    "category": b.category,
                    "description": b.description,
                }
            )
            for b in bills
        ],
    }


@register_tool(
    name="get_bill_details",
    description=(
        "Fetch the full line-item breakdown of one of the user's bills, given its bill_id "
        "(obtained from search_bills)."
    ),
    parameters={
        "type": "OBJECT",
        "properties": {
            "bill_id": {"type": "INTEGER", "description": "The id of the bill to inspect."}
        },
        "required": ["bill_id"],
    },
)
def get_bill_details(db: Session, user_id: int, bill_id: int):
    bill = db.query(Bill).filter(Bill.id == bill_id, Bill.user_id == user_id).first()
    if not bill:
        return {"error": f"No bill with id {bill_id} was found for this user."}

    items = (
        db.query(BillProduct)
        .join(Bill, BillProduct.bill_id == Bill.id)
        .filter(Bill.id == bill_id, Bill.user_id == user_id)
        .all()
    )

    return {
        "bill_id": bill.id,
        "merchant_name": bill.merchant_name,
        "date": bill.date,
        "amount": round(bill.total_amount, 2),
        "currency": bill.currency,
        "category": bill.category,
        "description": bill.description,
        "line_items": [
            {
                "name": item.product.name,
                "code": item.product.code,
                "price": round(item.price, 2),
                "quantity": item.quantity,
            }
            for item in items
        ],
    }
