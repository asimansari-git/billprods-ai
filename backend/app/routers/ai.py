import json
from typing import List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from google.genai import types

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.chat import ChatSession, ChatMessage
from app.models.product import ProductCategory
from app.schemas.ai import (
    BillScanRequest,
    BatchBillScanRequest,
    ChatMessageRequest,
    ChatMessageResponse,
    ChatMessagesResponse,
    ChatSessionOut,
)
from app.services.ai_service import ai, process_bills_batch
from app.services.billing_service import deduct_tokens
from app.services.chat_tools import execute_tool, get_tool_schemas
from app.prompts import get_scan_bill_prompt, get_chat_prompt_v3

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

def _get_owned_session(db: Session, user_id: int, session_id: int) -> ChatSession:
    session = (
        db.query(ChatSession)
        .filter(ChatSession.id == session_id, ChatSession.user_id == user_id)
        .first()
    )
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found"
        )
    return session


def _resolve_chat_session(db: Session, user_id: int, session_id, first_message: str) -> ChatSession:
    if session_id:
        return _get_owned_session(db, user_id, session_id)

    latest = (
        db.query(ChatSession)
        .filter(ChatSession.user_id == user_id)
        .order_by(ChatSession.updated_at.desc(), ChatSession.id.desc())
        .first()
    )
    if latest:
        return latest

    now = datetime.utcnow()
    session = ChatSession(
        user_id=user_id,
        title=(first_message or "New chat")[:50],
        created_at=now,
        updated_at=now,
    )
    db.add(session)
    db.flush()
    return session


def _build_history(db: Session, session: ChatSession) -> List[dict]:
    window_messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.session_id == session.id)
        .order_by(ChatMessage.id.desc())
        .limit(settings.CHAT_HISTORY_WINDOW)
        .all()
    )
    window_messages.reverse()

    contents = []
    for message in window_messages:
        role = message.role if message.role in ("user", "model") else "user"
        if contents and contents[-1]["role"] == role:
            contents[-1]["parts"].append({"text": message.content})
        else:
            contents.append({"role": role, "parts": [{"text": message.content}]})
    while contents and contents[0]["role"] != "user":
        contents.pop(0)
    return contents


def _response_tokens(response) -> int:
    try:
        usage = response.usage_metadata
        return (usage.prompt_token_count or 0) + (usage.candidates_token_count or 0) * 3
    except Exception:
        return 0


def _execute_function_calls(response, db: Session, user_id: int) -> list:
    function_responses = []
    for call in response.function_calls:
        result = execute_tool(call.name, dict(call.args or {}), db, user_id)
        function_responses.append(types.Part(
            function_response=types.FunctionResponse(name=call.name, response=result)
        ))
    return function_responses


@router.get("/chat/sessions", response_model=List[ChatSessionOut])
def list_chat_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sessions = (
        db.query(ChatSession)
        .filter(ChatSession.user_id == current_user.id)
        .order_by(ChatSession.updated_at.desc(), ChatSession.id.desc())
        .all()
    )
    return sessions


@router.get("/chat/sessions/{session_id}/messages", response_model=ChatMessagesResponse)
def get_chat_session_messages(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    session = _get_owned_session(db, current_user.id, session_id)
    return ChatMessagesResponse(
        session_id=session.id,
        messages=session.messages
    )


@router.delete("/chat/sessions/{session_id}")
def delete_chat_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    session = _get_owned_session(db, current_user.id, session_id)
    db.delete(session)
    db.commit()
    return {"status": "deleted", "session_id": session_id}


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
        system_instruction = get_chat_prompt_v3(datetime.utcnow().strftime("%Y-%m-%d"))
        session = _resolve_chat_session(db, current_user.id, request.session_id, request.message)
        history = _build_history(db, session)

        genai_chat = ai.chats.create(
            model=settings.CHAT_MODLE,
            config={
                'system_instruction': system_instruction,
                'tools': [{'function_declarations': get_tool_schemas()}],
                'automatic_function_calling': {'disable': True},
            },
            history=history
        )

        response = genai_chat.send_message(message=request.message)
        tokens_used = _response_tokens(response)
        tool_rounds = 0

        while response.function_calls and tool_rounds < settings.CHAT_MAX_TOOL_ROUNDS:
            function_responses = _execute_function_calls(response, db, current_user.id)
            response = genai_chat.send_message(message=function_responses)
            tokens_used += _response_tokens(response)
            tool_rounds += 1

        if response.function_calls:
            function_responses = _execute_function_calls(response, db, current_user.id)
            function_responses.append(types.Part(
                text="Tool call limit reached. Using the data already retrieved, answer the user's question in plain text now."
            ))
            response = genai_chat.send_message(message=function_responses)
            tokens_used += _response_tokens(response)

        reply = response.text or "I'm sorry, I couldn't generate a response at this time."

        if tokens_used == 0:
            tokens_used = (len(system_instruction) + len(request.message) + len(reply)) // 4

        if tokens_used > 0:
            background_tasks.add_task(deduct_tokens, db, current_user.id, tokens_used)

        now = datetime.utcnow()
        db.add(ChatMessage(session_id=session.id, role="user", content=request.message, created_at=now))
        db.add(ChatMessage(session_id=session.id, role="model", content=reply, created_at=now))
        session.updated_at = now
        db.commit()

        return ChatMessageResponse(response=reply, session_id=session.id)

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error in chat: {str(e)}"
        )
