from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import verify_admin_secret
from app.schemas.user import CouponCreateRequest, CouponCreateResponse
from scripts.generate_coupons import create_coupon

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
        db=db
    )

    return CouponCreateResponse(generated=len(codes), codes=codes)
