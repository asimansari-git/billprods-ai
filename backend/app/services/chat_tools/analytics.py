from collections import defaultdict

from sqlalchemy.orm import Session

from app.models.bill import Bill, BillProduct
from app.models.product import Product, ProductCategory
from app.services.chat_tools.base import register_tool


def _fetch_bill_rows(db: Session, user_id: int, date_from=None, date_to=None):
    query = db.query(
        Bill.date, Bill.total_amount, Bill.currency, Bill.category, Bill.merchant_name
    ).filter(Bill.user_id == user_id)
    if date_from:
        query = query.filter(Bill.date >= date_from)
    if date_to:
        query = query.filter(Bill.date <= date_to)
    return query.all()


def _fetch_product_category_rows(db: Session, user_id: int, date_from=None, date_to=None):
    query = (
        db.query(BillProduct.price, BillProduct.quantity, Bill.currency, ProductCategory.name)
        .join(Product, BillProduct.product_id == Product.id)
        .join(Bill, BillProduct.bill_id == Bill.id)
        .outerjoin(ProductCategory, Product.category_id == ProductCategory.id)
        .filter(Bill.user_id == user_id)
    )
    if date_from:
        query = query.filter(Bill.date >= date_from)
    if date_to:
        query = query.filter(Bill.date <= date_to)
    return query.all()


@register_tool(
    name="get_spending_summary",
    description=(
        "Aggregate spending statistics over the user's bills: total spend per currency, monthly "
        "breakdown and per-category breakdown. Use this instead of summing bills manually. "
        "Optional date range filters (YYYY-MM-DD). By default categories come from the bill's "
        "overall category (Groceries, Shopping, ...). Set group_by='product_category' to break "
        "spending down by the user's custom product categories (e.g. Back Panel, Housing, "
        "Display) computed from bill line items."
    ),
    parameters={
        "type": "OBJECT",
        "properties": {
            "date_from": {"type": "STRING", "description": "Start date inclusive, format YYYY-MM-DD."},
            "date_to": {"type": "STRING", "description": "End date inclusive, format YYYY-MM-DD."},
            "group_by": {
                "type": "STRING",
                "description": (
                    "'bill_category' (default) groups by the bill's overall category; "
                    "'product_category' groups line items by the user's custom product categories."
                ),
                "enum": ["bill_category", "product_category"],
            },
        },
    },
)
def get_spending_summary(
    db: Session,
    user_id: int,
    date_from: str = None,
    date_to: str = None,
    group_by: str = "bill_category",
):
    if group_by == "product_category":
        return _product_category_summary(db, user_id, date_from, date_to)
    return _bill_category_summary(db, user_id, date_from, date_to)


def _bill_category_summary(db: Session, user_id: int, date_from=None, date_to=None):
    rows = _fetch_bill_rows(db, user_id, date_from, date_to)

    if not rows:
        return {
            "total_bills": 0,
            "note": "No bills found in the requested range." if (date_from or date_to) else "The user has no bills yet.",
        }

    totals_by_currency = defaultdict(float)
    monthly = defaultdict(float)
    by_category = defaultdict(float)
    for date, amount, currency, category, _merchant in rows:
        currency = currency or ""
        totals_by_currency[currency] += amount or 0.0
        month = str(date)[:7]
        monthly[(month, currency)] += amount or 0.0
        by_category[(category, currency)] += amount or 0.0

    return {
        "total_bills": len(rows),
        "totals_by_currency": {c: round(v, 2) for c, v in sorted(totals_by_currency.items())},
        "monthly_totals": [
            {"month": month, "currency": currency, "total": round(total, 2)}
            for (month, currency), total in sorted(monthly.items())
        ],
        "category_totals": [
            {"category": cat, "currency": currency, "total": round(total, 2)}
            for (cat, currency), total in sorted(by_category.items(), key=lambda kv: -kv[1])
        ],
    }


def _product_category_summary(db: Session, user_id: int, date_from=None, date_to=None):
    rows = _fetch_product_category_rows(db, user_id, date_from, date_to)

    if not rows:
        return {
            "total_line_items": 0,
            "note": (
                "No line items found in the requested range."
                if (date_from or date_to)
                else "The user has no bill line items yet."
            ),
        }

    totals_by_currency = defaultdict(float)
    by_category = defaultdict(float)
    items_by_category = defaultdict(int)
    for price, quantity, currency, category in rows:
        currency = currency or ""
        line_total = (price or 0.0) * (quantity or 1)
        totals_by_currency[currency] += line_total
        key = ((category or "Uncategorized").strip() or "Uncategorized", currency)
        by_category[key] += line_total
        items_by_category[key] += quantity or 1

    return {
        "grouping": "product_category",
        "total_line_items": len(rows),
        "totals_by_currency": {c: round(v, 2) for c, v in sorted(totals_by_currency.items())},
        "category_totals": [
            {
                "category": cat,
                "currency": currency,
                "total_spent": round(total, 2),
                "items_purchased": items_by_category[(cat, currency)],
            }
            for (cat, currency), total in sorted(by_category.items(), key=lambda kv: -kv[1])
        ],
    }


def _top_by(db: Session, user_id: int, field_column, limit: int, label: str, result_key: str):
    rows = db.query(field_column, Bill.total_amount, Bill.currency).filter(Bill.user_id == user_id).all()

    totals = defaultdict(float)
    counts = defaultdict(int)
    for value, amount, currency in rows:
        key = ((value or "Unknown").strip() or "Unknown", currency or "")
        totals[key] += amount or 0.0
        counts[key] += 1

    ranked = sorted(totals.items(), key=lambda kv: -kv[1])[:limit]
    return {
        result_key: [
            {
                label: value,
                "currency": currency,
                "total_spent": round(total, 2),
                "bill_count": counts[(value, currency)],
            }
            for (value, currency), total in ranked
        ]
    }


@register_tool(
    name="get_top_merchants",
    description="Rank the merchants the user has spent the most at, highest total first.",
    parameters={
        "type": "OBJECT",
        "properties": {
            "limit": {"type": "INTEGER", "description": "Number of merchants to return (default 5, max 50)."}
        },
    },
)
def get_top_merchants(db: Session, user_id: int, limit: int = 5):
    return _top_by(db, user_id, Bill.merchant_name, limit, "merchant", "top_merchants")


@register_tool(
    name="get_top_categories",
    description="Rank the bill categories the user has spent the most in, highest total first.",
    parameters={
        "type": "OBJECT",
        "properties": {
            "limit": {"type": "INTEGER", "description": "Number of categories to return (default 5, max 50)."}
        },
    },
)
def get_top_categories(db: Session, user_id: int, limit: int = 5):
    return _top_by(db, user_id, Bill.category, limit, "category", "top_categories")
