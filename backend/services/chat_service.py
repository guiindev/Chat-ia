from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status
from backend.models.conversation import Conversation
from backend.models.message import Message
from backend.services.gemini_service import generate_chat_response
from backend.utils.validators import validate_message_length


async def create_conversation(db: AsyncSession, user_id: int, title: str = "Nova conversa", tool: str = "chat") -> Conversation:
    conversation = Conversation(user_id=user_id, title=title, tool=tool)
    db.add(conversation)
    await db.flush()
    await db.refresh(conversation)
    return conversation


async def get_conversation_messages(db: AsyncSession, conversation_id: int, user_id: int) -> list[Message]:
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == user_id,
        )
    )
    conversation = result.scalar_one_or_none()
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversa não encontrada.",
        )

    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.asc())
    )
    return list(result.scalars().all())


async def send_message(
    db: AsyncSession,
    user_id: int,
    content: str,
    api_key: str,
    conversation_id: int | None = None,
) -> dict:
    content = validate_message_length(content)

    if conversation_id:
        result = await db.execute(
            select(Conversation).where(
                Conversation.id == conversation_id,
                Conversation.user_id == user_id,
            )
        )
        conversation = result.scalar_one_or_none()
        if not conversation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversa não encontrada.",
            )
    else:
        title = content[:60] + "..." if len(content) > 60 else content
        conversation = await create_conversation(db, user_id, title=title, tool="chat")

    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.created_at.asc())
    )
    existing_messages = list(result.scalars().all())

    history = [
        {"role": msg.role, "content": msg.content}
        for msg in existing_messages
    ]

    user_message = Message(
        conversation_id=conversation.id,
        role="user",
        content=content,
    )
    db.add(user_message)
    await db.flush()

    ai_response = await generate_chat_response(history, content, api_key)

    ai_message = Message(
        conversation_id=conversation.id,
        role="model",
        content=ai_response,
    )
    db.add(ai_message)
    await db.flush()
    await db.refresh(ai_message)

    return {
        "conversation_id": conversation.id,
        "conversation_title": conversation.title,
        "user_message": {"id": user_message.id, "role": "user", "content": content},
        "ai_message": {"id": ai_message.id, "role": "model", "content": ai_response},
    }
