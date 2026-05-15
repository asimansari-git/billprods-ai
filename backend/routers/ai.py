from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from google import genai
from google.genai import types
from config import settings

from database import get_db, SessionLocal
from models import User, Bill, BillProduct, Product, Notification, ProductCategory, CategoryKeyword
from schemas import BillScanRequest, BatchBillScanRequest, ChatMessageRequest, ChatMessageResponse
from auth import get_current_user
from prompts import get_scan_bill_prompt, get_chat_prompt
import json
import time
from datetime import datetime
from pydantic import BaseModel, Field


router = APIRouter(prefix="/api/ai", tags=["AI"])

# Initialize Gemini AI
GEMINI_API_KEY = settings.GEMINI_API_KEY
if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY not found in environment variables")

ai = genai.Client(api_key=GEMINI_API_KEY)

def deduct_tokens(db: Session, user_id: int, tokens_used: int):
    """Background task to deduct tokens from a user."""
    from models import User
    try:
        print("IN- DEDUCT TOKENS")
        print("TOKENS USED ::", tokens_used)
        user = db.query(User).filter(User.id == user_id).first()
        if user: # Check if user exists
            user.token_balance = max(0, user.token_balance - tokens_used)
            db.commit()
    except Exception as e:
        print(f"Error deducting tokens: {str(e)}")

class ProductItemSchema(BaseModel):
    name: str = Field(description="Product name")
    code: str = Field(description="Product code", default=None)
    price: float = Field(description="Product price")
    quantity: int = Field(description="Product quantity")
    decimals: int = Field(description="Product decimals")

class BillSchema(BaseModel):
    merchant_name: str = Field(description="Merchant name")
    total_amount: float = Field(description="Total amount")
    date: str = Field(description="Date")
    category: str = Field(description="Category")
    description: str = Field(description="Description")
    currency: str = Field(description="Currency in symbol like ₹, $, £")
    products: list[ProductItemSchema] = Field(description="Products")
    decimals: int = Field(description="Bill decimals")

def process_bills_batch(user_id: int, files_data: list):
    """
    Background task to process a batch of bills.
    """
    db = SessionLocal()
    success_count = 0
    failed_files = []
    
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            return

        # Fetch category map
        user_categories = db.query(ProductCategory).filter(ProductCategory.user_id == user_id).all()
        category_map = []
        for cat in user_categories:
            for kw in cat.keywords:
                category_map.append({'category_id': cat.id, 'keyword': kw.keyword.lower()})
        category_map.sort(key=lambda x: len(x['keyword']), reverse=True)
        print("CATEGORY MAP ::", category_map)
        for file in files_data:
            print("FILE IN BACKGROUND ... ")
            max_retries = 3
            success = False
            for attempt in range(max_retries):
                try:
                    print("AI IN BACKGROUND ... ")
                    response = ai.models.generate_content(
                        model=settings.SCAN_MODLE,
                        contents=[types.Part.from_bytes(
                            data=file["image_data"],
                            mime_type=file["mime_type"],
                        ),
                        get_scan_bill_prompt()],
                        #     'parts': [
                        #         {'inline_data': {'mime_type': file['mime_type'], 'data': file['image_data']}},
                        #         {'text': get_scan_bill_prompt()}
                        #     ]
                        # },
                        config={
                            'response_mime_type': "application/json",
                            'response_json_schema': BillSchema.model_json_schema()
                        }
                    )
                    print("AI IN BACKGROUND RESPONSE ::", response)
                    text = response.text
                    if not text:
                        print("EMPTY RESPONSE IN BACKGROUND")
                        raise ValueError("Empty response")
                    print("BILL PARSED TEXT IN BACKGROUND ::", text)    
                    try:
                        result = BillSchema.model_validate_json(text)
                    except Exception as e:
                        print(f"Error validating schema: {e}")
                        # print(text)
                    print(text)
                    result = json.loads(text)
                    print("PARSED RESULT IN JSON ...")
                    # Manual Total Calculation safety net
                    calculated_total = 0.0
                    if "products" in result and result["products"]:
                        for p in result["products"]:
                            calculated_total += (p.get("price", 0) * p.get("quantity", 1))
                            
                    # If totalAmount missing or we want to override safely:
                    if not result.get("total_amount") and calculated_total > 0:
                        result["total_amount"] = calculated_total
                        
                    # Save to DB directly!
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
                    db.flush() # get id
                    
                    # Products
                    if "products" in result and result["products"]:
                        for p_data in result["products"]:
                            p_name = p_data.get("name", "")
                            p_name_lower = p_name.lower()
                            
                            matched_category_id = None
                            for cmap in category_map:
                                if cmap['keyword'] in p_name_lower:
                                    matched_category_id = cmap['category_id']
                                    break
                                    
                            # Find or create product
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
                                # Update existing product's category if a new match is found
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

                    # Estimate tokens uses
                    try:
                        output_tokens = response.usage_metadata.candidates_token_count
                        tokens_used = response.usage_metadata.prompt_token_count + output_tokens*3
                        if tokens_used <= 0:
                            tokens_used = 150
                        user.token_balance = max(0, user.token_balance - tokens_used)
                    except:
                        pass
                        
                    success = True
                    success_count += 1
                    break # Break retry loop!
                    
                except Exception as e:
                    print(f"Batch inner loop error (attempt {attempt+1}): {e}")
                    time.sleep(1) # simple backoff
                    
            if not success:
                failed_files.append(file['filename'])

        # Notify User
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


@router.post("/scan-bill")
async def scan_bill(
    request: BillScanRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Saves the image locally and triggers Gemini to extract JSON.
    Returns the parsed Python dict.
    """
    print("IN- SCAN BILL")
    if current_user.token_balance <= 0:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="Tokens exhausted. Please redeem a coupon to use the AI."
        )
    
    try:
        print("IN- SCAN BILL:: TRY BLOCK:: IMAGE DATA") 
        response = ai.models.generate_content(
            model=settings.SCAN_MODLE,
            contents={
                'parts': [
                    {
                        'inline_data': {
                            'mime_type': request.mime_type,
                            'data': request.image_data
                        }
                    },
                    {
                        'text': get_scan_bill_prompt()
                    }
                ]
            },
            config={
                'response_mime_type': "application/json",
                'response_schema': {
                    'type': genai.types.Type.OBJECT,
                    'properties': {
                        'merchantName': {'type': genai.types.Type.STRING},
                        'totalAmount': {'type': genai.types.Type.NUMBER},
                        'decimals': {'type': genai.types.Type.NUMBER, 'description': "Number of decimals in the bill amount."},
                        'date': {'type': genai.types.Type.STRING},
                        'category': {'type': genai.types.Type.STRING},
                        'description': {'type': genai.types.Type.STRING},
                        'currency': {'type': genai.types.Type.STRING, 'description': "Currency symbol, default to ₹"},
                        'products': {
                            'type': genai.types.Type.ARRAY,
                            'items': {
                                'type': genai.types.Type.OBJECT,
                                'properties': {
                                    'name': {'type': genai.types.Type.STRING},
                                    'code': {'type': genai.types.Type.STRING},
                                    'price': {'type': genai.types.Type.NUMBER},
                                    'quantity': {'type': genai.types.Type.NUMBER},
                                    'decimals': {'type': genai.types.Type.NUMBER, 'description': "Number of decimals in the price."}
                                },
                                'required': ["name", "price"]
                            }
                        }
                    },
                    'required': ["merchantName", "totalAmount"]
                }
            }
        )

        print("IN- SCAN BILL:: TRY BLOCK:: RESPONSE")
        text = response.text
        if not text:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to extract bill information"
            )    
        
        print("IN- SCAN BILL:: TRY BLOCK:: TEXT")
        import json
        result = json.loads(text)

        output_tokens = response.usage_metadata.candidates_token_count
        tokens_used = response.usage_metadata.prompt_token_count + output_tokens*3
        print("TOKENS USED ::", tokens_used)
        print("OUTPUT TOKENS ::", output_tokens)
        print("OUTPUT_TOKENS_PROCESSED ::", output_tokens*3)
        print("INPUT TOKEN ::", response.usage_metadata.prompt_token_count) 
        
        # Extract token usage and deduct
        try:
            print("IN- SCAN BILL:: TRY BLOCK:: TOKEN USAGE")
            # Gemini API response for generate_content doesn't directly expose token counts in 'usage_metadata'
            # This part assumes a future API update or a custom wrapper that provides this.
            # For now, we'll use a placeholder or estimate if direct access isn't available.
            # If `response.usage_metadata` exists and contains `totalTokenCount`, use it.
            output_tokens = response.usage_metadata.candidates_token_count
            tokens_used = response.usage_metadata.prompt_token_count + output_tokens*3
            if tokens_used == 0: # Fallback if direct token count not available, estimate
                # A very rough estimation: 1 token per 4 characters for text, plus image cost
                # This is highly inaccurate and should be replaced by actual API usage data.
                tokens_used = (len(get_scan_bill_prompt()) + len(text)) // 4 + 100 # +100 for image
            
            if tokens_used > 0:
                background_tasks.add_task(deduct_tokens, db, current_user.id, tokens_used)
        except Exception as e:
            print(f"Error estimating or deducting tokens for scan-bill: {e}")
            pass # Don't block the user if token deduction fails

        print("IN- SCAN BILL:: TRY BLOCK:: RETURN")
        result = json.loads(text)
        result["mime_type"] = request.mime_type
        
        # Apply categorisation for preview
        user_categories = db.query(ProductCategory).filter(ProductCategory.user_id == current_user.id).all()
        category_map = []
        for cat in user_categories:
            for kw in cat.keywords:
                category_map.append({'category_id': cat.id, 'keyword': kw.keyword.lower()})
        category_map.sort(key=lambda x: len(x['keyword']), reverse=True)
        
        if "products" in result and result["products"]:
            for p_data in result["products"]:
                p_name_lower = p_data.get("name", "").lower()
                for cmap in category_map:
                    if cmap['keyword'] in p_name_lower:
                        p_data["category_id"] = cmap['category_id']
                        break
        
        return result
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error analyzing bill: {str(e)}"
        )

@router.post("/batch-scan-bills")
async def batch_scan_bills(
    request: BatchBillScanRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user)
):
    """
    Accepts an array of bills and processes them in the background.
    """
    if current_user.token_balance <= 0:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="Tokens exhausted. Please redeem a coupon to use the AI."
        )
        
    if not request.files:
         raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No files provided"
         )

    # Dump file objects to basic dicts to prevent Pydantic pickling issues
    files_data = [
        {"filename": f.filename, "image_data": f.image_data, "mime_type": f.mime_type} 
        for f in request.files
    ]
         
    # Trigger background job
    background_tasks.add_task(process_bills_batch, current_user.id, files_data)
    
    return {"status": "processing", "message": f"Processing {len(request.files)} bills in the background."}

@router.post("/chat", response_model=ChatMessageResponse)
def chat(
    request: ChatMessageRequest,
    background_tasks: BackgroundTasks, # Added BackgroundTasks
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Chat with the financial assistant about your bills."""
    print("IN- CHAT")
    if current_user.token_balance <= 0:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="Credits exhausted. Please redeem a coupon to use the AI."
        )

    try:

        # Get user's bills (without image data to reduce payload)
        bills = db.query(Bill).filter(Bill.user_id == current_user.id).all()
        sanitized_bills = [
            {
                "id": bill.id,
                "merchant_name": bill.merchant_name,
                "date": bill.date,
                "total_amount": bill.real_total_amount,
                "currency": bill.currency,
                "category": bill.category,
                "description": bill.description
            }
            for bill in bills
        ]
        print("IN- CHAT:: SANITIZED BILLS")
        import json
        system_instruction = get_chat_prompt(json.dumps(sanitized_bills))
        print("IN- CHAT:: SYSTEM INSTRUCTION")

        chat = ai.chats.create(
            model=settings.CHAT_MODLE,
            config={
                'system_instruction': system_instruction,
            },
            history=request.history or []
        )
        print("IN- CHAT:: CHAT SESSION")
        response = chat.send_message(message=request.message)
        print("IN- CHAT:: CHAT SESSION")

        # Deduct tokens
        try:
            output_tokens = response.usage_metadata.candidates_token_count
            tokens_used = response.usage_metadata.prompt_token_count + output_tokens*3
            if tokens_used == 0: # Fallback if direct token count not available, estimate
                tokens_used = (len(system_instruction) + len(request.message) + len(response.text or "")) // 4
            
            if tokens_used > 0:
                background_tasks.add_task(deduct_tokens, db, current_user.id, tokens_used)
        except Exception as e:
            print(f"Error estimating or deducting tokens for chat: {e}")
            pass # Don't block the user if token deduction fails
            
        return ChatMessageResponse(
            response=response.text or "I'm sorry, I couldn't generate a response at this time."
        )
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error in chat: {str(e)}"
        )
