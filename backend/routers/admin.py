from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.orm import Session
from database import get_db
from generate_coupons import create_coupon
from schemas import CouponCreateRequest, CouponCreateResponse
from auth import verify_admin_secret

router = APIRouter(prefix="/api/admin", tags=["Admin"])

@router.post(
    "/coupons",
    response_model=CouponCreateResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(verify_admin_secret)]
)
def admin_create_coupons(
    body: CouponCreateRequest,
    db: Session = Depends(get_db)
):
    """
    Create one or more coupon codes.

    Headers:
        X-Admin-Secret: <ADMIN_SECRET from .env>

    Body:
        price  – display / reference price (e.g. 9.99)
        tokens – AI token grant (e.g. 500000)
        days   – subscription days to add (e.g. 30)
        count  – how many unique codes to generate (default 1)
    """
    if body.count < 1 or body.count > 500:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="count must be between 1 and 500"
        )

    codes = create_coupon(
        price=body.price,
        tokens=body.tokens,
        days=body.days,
        count=body.count,
        db=db           # pass the managed session from FastAPI
    )

    return CouponCreateResponse(generated=len(codes), codes=codes)
