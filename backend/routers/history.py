from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.services.history_service import (
    list_conversations,
    get_conversation_with_messages,
    rename_conversation,
    delete_conversation,
    delete_all_conversations,
)
from backend.utils.security import get_current_user_id

router = APIRouter(prefix="/api/history", tags=["Histórico"])


class ConversationSummary(BaseModel):
    id: int
    title: str
    tool: str
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}


class RenameRequest(BaseModel):
    title: str


class DeleteAllResponse(BaseModel):
    message: str
    deleted_count: int


@router.get("", response_model=list[ConversationSummary])
async def get_history(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    conversations = await list_conversations(db, user_id)
    return [
        ConversationSummary(
            id=c.id,
            title=c.title,
            tool=c.tool,
            created_at=c.created_at.isoformat(),
            updated_at=c.updated_at.isoformat(),
        )
        for c in conversations
    ]


@router.get("/{conversation_id}")
async def get_conversation(
    conversation_id: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    return await get_conversation_with_messages(db, conversation_id, user_id)


@router.patch("/{conversation_id}/rename", response_model=ConversationSummary)
async def rename(
    conversation_id: int,
    body: RenameRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    conversation = await rename_conversation(db, conversation_id, user_id, body.title)
    return ConversationSummary(
        id=conversation.id,
        title=conversation.title,
        tool=conversation.tool,
        created_at=conversation.created_at.isoformat(),
        updated_at=conversation.updated_at.isoformat(),
    )


@router.delete("/{conversation_id}", status_code=204)
async def delete(
    conversation_id: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    await delete_conversation(db, conversation_id, user_id)


@router.delete("", response_model=DeleteAllResponse)
async def delete_all(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    count = await delete_all_conversations(db, user_id)
    return DeleteAllResponse(
        message=f"{count} conversa(s) excluída(s) com sucesso.",
        deleted_count=count,
    )
