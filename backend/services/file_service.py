import uuid
import aiofiles
from pathlib import Path
from fastapi import UploadFile, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from backend.models.file import UploadedFile
from backend.utils.validators import validate_file_extension, validate_file_size
from backend.utils.file_parser import extract_text_from_file, truncate_text
from backend.config import get_settings

settings = get_settings()

UPLOAD_DIR = Path("backend/uploads")


async def save_uploaded_file(db: AsyncSession, user_id: int, file: UploadFile) -> UploadedFile:
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Nome de arquivo inválido.",
        )

    file_ext = validate_file_extension(file.filename)

    content = await file.read()
    validate_file_size(len(content), settings.max_upload_size_bytes)

    stored_name = f"{uuid.uuid4().hex}.{file_ext}"
    file_path = UPLOAD_DIR / stored_name

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

    async with aiofiles.open(file_path, "wb") as f:
        await f.write(content)

    try:
        extracted_text = await extract_text_from_file(str(file_path), file_ext)
        extracted_text = truncate_text(extracted_text)
    except HTTPException:
        file_path.unlink(missing_ok=True)
        raise

    uploaded_file = UploadedFile(
        user_id=user_id,
        original_name=file.filename,
        stored_name=stored_name,
        file_type=file_ext,
        size_bytes=len(content),
        extracted_text=extracted_text,
    )
    db.add(uploaded_file)
    await db.flush()
    await db.refresh(uploaded_file)
    return uploaded_file


async def get_user_files(db: AsyncSession, user_id: int) -> list[UploadedFile]:
    result = await db.execute(
        select(UploadedFile)
        .where(UploadedFile.user_id == user_id)
        .order_by(UploadedFile.created_at.desc())
    )
    return list(result.scalars().all())


async def get_file_by_id(db: AsyncSession, file_id: int, user_id: int) -> UploadedFile:
    result = await db.execute(
        select(UploadedFile).where(
            UploadedFile.id == file_id,
            UploadedFile.user_id == user_id,
        )
    )
    uploaded_file = result.scalar_one_or_none()
    if not uploaded_file:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Arquivo não encontrado.",
        )
    return uploaded_file


async def delete_file(db: AsyncSession, file_id: int, user_id: int) -> None:
    uploaded_file = await get_file_by_id(db, file_id, user_id)
    file_path = UPLOAD_DIR / uploaded_file.stored_name
    file_path.unlink(missing_ok=True)
    await db.delete(uploaded_file)
    await db.flush()
