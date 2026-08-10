import json
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from google.genai import types

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.bill import Bill
from app.models.product import ProductCategory
from app.schemas.ai import BillScanRequest, BatchBillScanRequest, ChatMessageRequest, ChatMessageResponse
from app.services.ai_service import ai, process_bills_batch
from app.services.billing_service import deduct_tokens
from app.prompts import get_scan_bill_prompt, get_chat_prompt

router = APIRouter(prefix="/api/ai", tags=["AI"])

@router.post("/scan-bill")
async def scan_bill(
    request: BillScanRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.token_balance <= 0:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="Tokens exhausted. Please redeem a coupon to use the AI."
        )
    
    if not ai:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Gemini AI client not initialized"
        )

    try:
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
                'response_mime_type': "application/json"
            }
        )

        text = response.text
        if not text:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to extract bill information"
            )    
        
        result = json.loads(text)

        try:
            output_tokens = response.usage_metadata.candidates_token_count
            tokens_used = response.usage_metadata.prompt_token_count + output_tokens * 3
            if tokens_used == 0:
                tokens_used = (len(get_scan_bill_prompt()) + len(text)) // 4 + 100
            
            if tokens_used > 0:
                background_tasks.add_task(deduct_tokens, db, current_user.id, tokens_used)
        except Exception as e:
            print(f"Error estimating or deducting tokens for scan-bill: {e}")

        result["mime_type"] = request.mime_type
        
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

    files_data = [
        {"filename": f.filename, "image_data": f.image_data, "mime_type": f.mime_type} 
        for f in request.files
    ]
         
    background_tasks.add_task(process_bills_batch, current_user.id, files_data)
    
    return {"status": "processing", "message": f"Processing {len(request.files)} bills in the background."}

@router.post("/chat", response_model=ChatMessageResponse)
def chat(
    request: ChatMessageRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.token_balance <= 0:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="Credits exhausted. Please redeem a coupon to use the AI."
        )

    if not ai:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Gemini AI client not initialized"
        )

    try:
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
        system_instruction = get_chat_prompt(json.dumps(sanitized_bills))

        chat_session = ai.chats.create(
            model=settings.CHAT_MODLE,
            config={
                'system_instruction': system_instruction,
            },
            history=request.history or []
        )
        response = chat_session.send_message(message=request.message)

        try:
            output_tokens = response.usage_metadata.candidates_token_count
            tokens_used = response.usage_metadata.prompt_token_count + output_tokens * 3
            if tokens_used == 0:
                tokens_used = (len(system_instruction) + len(request.message) + len(response.text or "")) // 4
            
            if tokens_used > 0:
                background_tasks.add_task(deduct_tokens, db, current_user.id, tokens_used)
        except Exception as e:
            print(f"Error estimating or deducting tokens for chat: {e}")
            
        return ChatMessageResponse(
            response=response.text or "I'm sorry, I couldn't generate a response at this time."
        )
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error in chat: {str(e)}"
        )
