from app.routers.auth import router as auth_router
from app.routers.billing import router as billing_router
from app.routers.bills import router as bills_router
from app.routers.products import router as products_router
from app.routers.ai import router as ai_router
from app.routers.admin import router as admin_router
from app.routers.notifications import router as notifications_router
from app.routers.categories import router as categories_router

__all__ = [
    "auth_router",
    "billing_router",
    "bills_router",
    "products_router",
    "ai_router",
    "admin_router",
    "notifications_router",
    "categories_router",
]
