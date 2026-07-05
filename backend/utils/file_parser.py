import io
import aiofiles
from pathlib import Path
from fastapi import HTTPException, status


async def extract_text_from_file(file_path: str, file_type: str) -> str:
    handlers = {
        "txt": _extract_from_txt,
        "pdf": _extract_from_pdf,
        "docx": _extract_from_docx,
    }

    handler = handlers.get(file_type.lower())
    if not handler:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Tipo de arquivo '{file_type}' não suportado para extração de texto.",
        )

    return await handler(file_path)


async def _extract_from_txt(file_path: str) -> str:
    async with aiofiles.open(file_path, mode="r", encoding="utf-8", errors="ignore") as f:
        content = await f.read()
    return content.strip()


async def _extract_from_pdf(file_path: str) -> str:
    import PyPDF2

    async with aiofiles.open(file_path, mode="rb") as f:
        raw = await f.read()

    reader = PyPDF2.PdfReader(io.BytesIO(raw))

    if not reader.pages:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="O PDF não contém páginas legíveis.",
        )

    pages_text = []
    for page in reader.pages:
        text = page.extract_text()
        if text:
            pages_text.append(text.strip())

    full_text = "\n\n".join(pages_text).strip()

    if not full_text:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Não foi possível extrair texto do PDF. O arquivo pode conter apenas imagens.",
        )

    return full_text


async def _extract_from_docx(file_path: str) -> str:
    from docx import Document

    async with aiofiles.open(file_path, mode="rb") as f:
        raw = await f.read()

    doc = Document(io.BytesIO(raw))

    paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]

    if not paragraphs:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="O documento DOCX não contém texto extraível.",
        )

    return "\n\n".join(paragraphs)


def truncate_text(text: str, max_chars: int = 30000) -> str:
    if len(text) <= max_chars:
        return text
    return text[:max_chars] + "\n\n[Texto truncado devido ao tamanho máximo permitido]"
