from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from google import genai
from google.genai import types
import os
from dotenv import load_dotenv

from database import get_db
from models import User, Bill
from schemas import BillScanRequest, ChatMessageRequest, ChatMessageResponse
from auth import get_current_user
from prompts import get_scan_bill_prompt

load_dotenv()

router = APIRouter(prefix="/api/ai", tags=["AI"])

# Initialize Gemini AI
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY not found in environment variables")

ai = genai.Client(api_key=GEMINI_API_KEY)

@router.post("/scan-bill")
def scan_bill(
    request: BillScanRequest,
    current_user: User = Depends(get_current_user)
):
    print("Request arrived from user")
    print("Request from user: ",request.mime_type)
    """Analyze a bill image and extract information using Gemini AI."""
    try:
        response = ai.models.generate_content(
            model='gemini-2.5-flash',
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
                        'date': {'type': genai.types.Type.STRING},
                        'category': {'type': genai.types.Type.STRING},
                        'description': {'type': genai.types.Type.STRING},
                        'currency': {'type': genai.types.Type.STRING, 'description': "Currency symbol, default to $"},
                        'products': {
                            'type': genai.types.Type.ARRAY,
                            'items': {
                                'type': genai.types.Type.OBJECT,
                                'properties': {
                                    'name': {'type': genai.types.Type.STRING},
                                    'code': {'type': genai.types.Type.STRING},
                                    'price': {'type': genai.types.Type.NUMBER},
                                    'quantity': {'type': genai.types.Type.NUMBER}
                                },
                                'required': ["name", "price"]
                            }
                        }
                    },
                    'required': ["merchantName", "totalAmount"]
                }
            }
        )

        print("Response from AI: ",response)
        text = response.text
        if not text:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to extract bill information"
            )
        
        import json
        return json.loads(text)
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error analyzing bill: {str(e)}"
        )

@router.post("/chat", response_model=ChatMessageResponse)
def chat(
    request: ChatMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Chat with the financial assistant about your bills."""
    try:
        # Get user's bills (without image data to reduce payload)
        bills = db.query(Bill).filter(Bill.user_id == current_user.id).all()
        sanitized_bills = [
            {
                "id": bill.id,
                "merchant_name": bill.merchant_name,
                "date": bill.date,
                "total_amount": bill.total_amount,
                "currency": bill.currency,
                "category": bill.category,
                "description": bill.description
            }
            for bill in bills
        ]

        import json
        system_instruction = f"""You are a helpful financial assistant for the "BillMind AI" application.
        You have access to the user's bill history: {json.dumps(sanitized_bills)}.
        
        Your goal is to help users understand their spending, find specific bills, or get financial advice based on this data.
        - Be concise and friendly.
        - If asked about total spending, calculate it from the data provided.
        - If asked about specific merchants or categories, filter the data provided.
        - Format currency appropriately (e.g., $10.00)."""

        chat = ai.chats.create(
            model='gemini-2.5-flash',
            config={
                'system_instruction': system_instruction,
            },
            history=request.history or []
        )

        response = chat.send_message(message=request.message)
        return ChatMessageResponse(
            response=response.text or "I'm sorry, I couldn't generate a response at this time."
        )
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error in chat: {str(e)}"
        )
