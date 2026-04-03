from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from google import genai
from google.genai import types
from config import settings

from database import get_db
from models import User, Bill
from schemas import BillScanRequest, ChatMessageRequest, ChatMessageResponse
from auth import get_current_user
from prompts import get_scan_bill_prompt, get_chat_prompt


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
        return result
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error analyzing bill: {str(e)}"
        )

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
