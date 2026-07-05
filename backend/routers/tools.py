from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.services import (
    summarize,
    translate,
    generate_text_tool,
    explain_code,
    fix_code,
    generate_ideas,
    study_explain,
    study_questions,
    study_summary,
    chat_with_file,
)
from backend.services.auth_service import get_user_by_id
from backend.utils.security import get_current_user_id

router = APIRouter(prefix="/api/tools", tags=["Ferramentas de IA"])


class ToolResponse(BaseModel):
    conversation_id: int
    result: str


class SummarizeRequest(BaseModel):
    text: str


class TranslateRequest(BaseModel):
    text: str
    language: str = "Inglês"


class GenerateTextRequest(BaseModel):
    content_type: str
    context: str


class CodeRequest(BaseModel):
    code: str


class IdeasRequest(BaseModel):
    topic: str
    count: int = 5


class StudyExplainRequest(BaseModel):
    topic: str


class StudyQuestionsRequest(BaseModel):
    content: str
    count: int = 5


class StudySummaryRequest(BaseModel):
    content: str


class ChatWithFileRequest(BaseModel):
    file_content: str
    question: str


async def _get_api_key(user_id: int, db: AsyncSession) -> str:
    user = await get_user_by_id(db, user_id)
    if not user.gemini_api_key:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Configure sua chave da API Gemini nas configurações da conta para usar a IA.",
        )
    return user.gemini_api_key


@router.post("/summarize", response_model=ToolResponse)
async def api_summarize(
    body: SummarizeRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    api_key = await _get_api_key(user_id, db)
    return await summarize(db, user_id, body.text, api_key)


@router.post("/translate", response_model=ToolResponse)
async def api_translate(
    body: TranslateRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    api_key = await _get_api_key(user_id, db)
    return await translate(db, user_id, body.text, body.language, api_key)


@router.post("/generate", response_model=ToolResponse)
async def api_generate(
    body: GenerateTextRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    api_key = await _get_api_key(user_id, db)
    return await generate_text_tool(db, user_id, body.content_type, body.context, api_key)


@router.post("/explain-code", response_model=ToolResponse)
async def api_explain_code(
    body: CodeRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    api_key = await _get_api_key(user_id, db)
    return await explain_code(db, user_id, body.code, api_key)


@router.post("/fix-code", response_model=ToolResponse)
async def api_fix_code(
    body: CodeRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    api_key = await _get_api_key(user_id, db)
    return await fix_code(db, user_id, body.code, api_key)


@router.post("/ideas", response_model=ToolResponse)
async def api_ideas(
    body: IdeasRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    api_key = await _get_api_key(user_id, db)
    return await generate_ideas(db, user_id, body.topic, body.count, api_key)


@router.post("/study/explain", response_model=ToolResponse)
async def api_study_explain(
    body: StudyExplainRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    api_key = await _get_api_key(user_id, db)
    return await study_explain(db, user_id, body.topic, api_key)


@router.post("/study/questions", response_model=ToolResponse)
async def api_study_questions(
    body: StudyQuestionsRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    api_key = await _get_api_key(user_id, db)
    return await study_questions(db, user_id, body.content, body.count, api_key)


@router.post("/study/summary", response_model=ToolResponse)
async def api_study_summary(
    body: StudySummaryRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    api_key = await _get_api_key(user_id, db)
    return await study_summary(db, user_id, body.content, api_key)


@router.post("/chat-with-file", response_model=ToolResponse)
async def api_chat_with_file(
    body: ChatWithFileRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    api_key = await _get_api_key(user_id, db)
    return await chat_with_file(db, user_id, body.file_content, body.question, api_key)
