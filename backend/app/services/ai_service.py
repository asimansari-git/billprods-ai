import json
import time
from datetime import datetime
from google import genai
from google.genai import types
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import SessionLocal
from app.models.user import User
from app.models.bill import Bill, BillProduct
from app.models.product import Product, ProductCategory
from app.models.notification import Notification
from app.schemas.ai import BillSchema
from app.prompts import get_scan_bill_prompt, get_chat_prompt

# Initialize Gemini AI client
GEMINI_API_KEY = settings.GEMINI_API_KEY
ai = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

def process_bills_batch(user_id: int, files_data: list):
    """
    Background task to process a batch of bills.
    """
    if not ai:
        return
    db = SessionLocal()
    success_count = 0
    failed_files = []
    
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            return

        user_categories = db.query(ProductCategory).filter(ProductCategory.user_id == user_id).all()
        category_map = []
        for cat in user_categories:
            for kw in cat.keywords:
                category_map.append({'category_id': cat.id, 'keyword': kw.keyword.lower()})
        category_map.sort(key=lambda x: len(x['keyword']), reverse=True)

        for file in files_data:
            max_retries = 3
            success = False
            for attempt in range(max_retries):
                try:
                    response = ai.models.generate_content(
                        model=settings.SCAN_MODLE,
                        contents=[
                            types.Part.from_bytes(
                                data=file["image_data"],
                                mime_type=file["mime_type"],
                            ),
                            get_scan_bill_prompt()
                        ],
                        config={
                            'response_mime_type': "application/json",
                            'response_json_schema': BillSchema.model_json_schema()
                        }
                    )
                    text = response.text
                    if not text:
                        raise ValueError("Empty response")
                    
                    try:
                        result = BillSchema.model_validate_json(text)
                    except Exception:
                        pass

                    result = json.loads(text)
                    
                    calculated_total = 0.0
                    if "products" in result and result["products"]:
                        for p in result["products"]:
                            calculated_total += (p.get("price", 0) * p.get("quantity", 1))
                            
                    if not result.get("total_amount") and calculated_total > 0:
                        result["total_amount"] = calculated_total
                        
                    new_bill = Bill(
                        user_id=user_id,
                        merchant_name=result.get("merchant_name", "Unknown"),
                        date=result.get("date", datetime.utcnow().strftime("%Y-%m-%d")),
                        total_amount=result.get("total_amount", calculated_total),
                        currency=result.get("currency", "₹"),
                        category=result.get("category", "General"),
                        description=result.get("description", ""),
                        image_data=file['image_data'],
                        mime_type=file['mime_type'],
                        decimals=result.get("decimals", 0)
                    )
                    db.add(new_bill)
                    db.flush()
                    
                    if "products" in result and result["products"]:
                        for p_data in result["products"]:
                            p_name = p_data.get("name", "")
                            p_name_lower = p_name.lower()
                            
                            matched_category_id = None
                            for cmap in category_map:
                                if cmap['keyword'] in p_name_lower:
                                    matched_category_id = cmap['category_id']
                                    break
                                    
                            product = db.query(Product).filter(
                                Product.user_id == user_id, 
                                Product.name == p_name
                            ).first()
                            
                            if not product:
                                product = Product(
                                    user_id=user_id, 
                                    name=p_name, 
                                    code=p_data.get("code"),
                                    category_id=matched_category_id
                                )
                                db.add(product)
                                db.flush()
                            elif matched_category_id and product.category_id != matched_category_id:
                                product.category_id = matched_category_id
                                
                            product.total_quantity += p_data.get("quantity", 1)
                            
                            bill_product = BillProduct(
                                bill_id=new_bill.id,
                                product_id=product.id,
                                date=new_bill.date,
                                price=p_data.get("price", 0),
                                quantity=p_data.get("quantity", 1),
                                decimals=p_data.get("decimals", 0)
                            )
                            db.add(bill_product)

                    try:
                        output_tokens = response.usage_metadata.candidates_token_count
                        tokens_used = response.usage_metadata.prompt_token_count + output_tokens * 3
                        if tokens_used <= 0:
                            tokens_used = 150
                        user.token_balance = max(0, user.token_balance - tokens_used)
                    except Exception:
                        pass
                        
                    success = True
                    success_count += 1
                    break
                    
                except Exception as e:
                    print(f"Batch inner loop error (attempt {attempt+1}): {e}")
                    time.sleep(1)
                    
            if not success:
                failed_files.append(file['filename'])

        notif_msg = f"Processed {success_count} bill(s) successfully."
        if failed_files:
            notif_msg += f" Failed to process: {', '.join(failed_files[:3])}{'...' if len(failed_files)>3 else ''}"
            
        notification = Notification(
            user_id=user_id,
            message=notif_msg,
            type="success" if success_count > 0 else "error"
        )
        db.add(notification)
        db.commit()

    except Exception as e:
        print(f"Fatal batch processing error: {e}")
        db.rollback()
    finally:
        db.close()
