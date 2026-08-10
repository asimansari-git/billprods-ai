from app.services.email_service import send_verification_email, send_password_reset_email
from app.services.category_service import update_product_category
from app.services.billing_service import deduct_tokens, redeem_coupon_code
from app.services.product_service import get_user_products_with_history
from app.services.bill_service import get_user_bills, create_bill_for_user, get_dashboard_data_for_user, get_stats_for_user
from app.services.ai_service import process_bills_batch, ai
from app.services.auth_service import register_user, authenticate_user
