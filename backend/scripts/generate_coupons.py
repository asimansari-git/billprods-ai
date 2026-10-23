import secrets
import string
from app.core.database import SessionLocal, engine, Base
from app.models.user import Coupon

def generate_code(length=12):
    """Generate a secure, random alphanumeric code like BILL-ABCDE12345"""
    alphabet = string.ascii_uppercase + string.digits
    random_part = ''.join(secrets.choice(alphabet) for i in range(length))
    return f"BILL-{random_part}"

def create_coupon(price: float, tokens: int, days: int, count: int = 1, db=None):
    owned_session = db is None
    if owned_session:
        db = SessionLocal()

    try:
        created_codes = []
        for _ in range(count):
            code = generate_code()
            new_coupon = Coupon(
                code=code,
                price=price,
                tokens_granted=tokens,
                valid_days_granted=days
            )
            db.add(new_coupon)
            created_codes.append(code)
        
        db.commit()

        if owned_session:
            print(f"\n✅ Successfully generated {count} coupon(s)!")
            print("-" * 40)
            for code in created_codes:
                print(f"🎟️  Code: {code}")
            print("-" * 40)
            print(f"Value: {tokens:,} Tokens + {days} Days (Original Price setting: ${price})")
        
        return created_codes

    except Exception as e:
        print(f"Error generating coupons: {e}")
        db.rollback()
        raise
    finally:
        if owned_session:
            db.close()

if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    print("=== BillProd Admin: Coupon Generator ===")
    try:
        price = float(input("Enter price of this tier (e.g. 9.99): "))
        tokens = int(input("Enter allowed tokens (e.g. 500000) [0 for pure time]: "))
        days = int(input("Enter valid days granted (e.g. 30): "))
        count = int(input("How many unique codes to generate?: "))
        create_coupon(price, tokens, days, count)
    except KeyboardInterrupt:
        print("\nCancelled.")
    except ValueError:
        print("\nInvalid input. Please enter numbers.")
