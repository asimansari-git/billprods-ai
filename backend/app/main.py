from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base
from app.routers import (
    auth_router,
    billing_router,
    bills_router,
    products_router,
    ai_router,
    admin_router,
    notifications_router,
    categories_router,
)

# Create database tables
Base.metadata.create_all(bind=engine)

# Initialize FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API for BillProd AI - Smart bill tracker and financial assistant",
    version=settings.VERSION,
    docs_url="/docs" if not settings.is_production else None,
    redoc_url="/redoc" if not settings.is_production else None
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router)
app.include_router(billing_router)
app.include_router(bills_router)
app.include_router(products_router)
app.include_router(ai_router)
app.include_router(admin_router)
app.include_router(notifications_router)
app.include_router(categories_router)

@app.get("/")
def root():
    """Root endpoint - API health check."""
    return {
        "message": "BillProd AI API is running",
        "version": "1.0.0",
        "docs": "/docs"
    }

@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}
