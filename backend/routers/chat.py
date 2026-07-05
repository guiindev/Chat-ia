from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.services.chat_service import send_message, get_conversation_messages
from backend.services.auth_service import get_user_by_id
from backend.utils.security import get_current_user_id

router = APIRouter(prefix="/api/chat", tags=["Chat"])


class SendMessageRequest(BaseModel):
    content: str
    conversation_id: int | None = None


class MessageItem(BaseModel):
    id: int
    role: str
    content: str

    model_config = {"from_attributes": True}


class SendMessageResponse(BaseModel):
    conversation_id: int
    conversation_title: str
    user_message: MessageItem
    ai_message: MessageItem


@router.post("/message", response_model=SendMessageResponse)
async def chat_message(
    body: SendMessageRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    user = await get_user_by_id(db, user_id)
    if not user.gemini_api_key:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Configure sua chave da API Gemini nas configurações da conta para usar a IA.",
        )
    result = await send_message(
        db=db,
        user_id=user_id,
        content=body.content,
        api_key=user.gemini_api_key,
        conversation_id=body.conversation_id,
    )
    return result


@router.get("/{conversation_id}/messages", response_model=list[MessageItem])
async def get_messages(
    conversation_id: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    messages = await get_conversation_messages(db, conversation_id, user_id)
    return [MessageItem.model_validate(m) for m in messages]
