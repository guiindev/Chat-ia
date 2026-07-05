from fastapi import APIRouter, Depends, UploadFile, File
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.services.file_service import save_uploaded_file, get_user_files, get_file_by_id, delete_file
from backend.utils.security import get_current_user_id

router = APIRouter(prefix="/api/files", tags=["Arquivos"])


class FileResponse(BaseModel):
    id: int
    original_name: str
    file_type: str
    size_bytes: int
    created_at: str

    model_config = {"from_attributes": True}


class FileDetailResponse(FileResponse):
    extracted_text: str | None


class UploadResponse(BaseModel):
    message: str
    file: FileDetailResponse


@router.post("/upload", response_model=UploadResponse, status_code=201)
async def upload_file(
    file: UploadFile = File(...),
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    uploaded = await save_uploaded_file(db, user_id, file)
    return UploadResponse(
        message="Arquivo enviado e processado com sucesso.",
        file=FileDetailResponse(
            id=uploaded.id,
            original_name=uploaded.original_name,
            file_type=uploaded.file_type,
            size_bytes=uploaded.size_bytes,
            created_at=uploaded.created_at.isoformat(),
            extracted_text=uploaded.extracted_text,
        ),
    )


@router.get("", response_model=list[FileResponse])
async def list_files(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    files = await get_user_files(db, user_id)
    return [
        FileResponse(
            id=f.id,
            original_name=f.original_name,
            file_type=f.file_type,
            size_bytes=f.size_bytes,
            created_at=f.created_at.isoformat(),
        )
        for f in files
    ]


@router.get("/{file_id}", response_model=FileDetailResponse)
async def get_file(
    file_id: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    f = await get_file_by_id(db, file_id, user_id)
    return FileDetailResponse(
        id=f.id,
        original_name=f.original_name,
        file_type=f.file_type,
        size_bytes=f.size_bytes,
        created_at=f.created_at.isoformat(),
        extracted_text=f.extracted_text,
    )


@router.delete("/{file_id}", status_code=204)
async def remove_file(
    file_id: int,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    await delete_file(db, file_id, user_id)
