import httpx
from fastapi import HTTPException, status
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type

_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"
_MODEL = "gemini-2.0-flash"
_GENERATION_CONFIG = {
    "temperature": 0.7,
    "topP": 0.95,
    "topK": 40,
    "maxOutputTokens": 8192,
}


def _make_headers(api_key: str) -> dict:
    return {
        "Content-Type": "application/json",
        "x-goog-api-key": api_key,
    }


def _extract_text(data: dict) -> str:
    try:
        return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="A IA não retornou uma resposta válida.",
        )


def _handle_error(status_code: int, message: str) -> None:
    if status_code == 429:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Limite de requisições da API Gemini atingido. Tente novamente em instantes.",
        )
    if status_code == 401:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Chave da API Gemini inválida. Verifique sua chave nas configurações da conta.",
        )
    raise HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail=f"Erro da API Gemini ({status_code}): {message[:200]}",
    )


@retry(
    retry=retry_if_exception_type(HTTPException),
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=2, max=10),
    reraise=True,
)
async def generate_text(prompt: str, api_key: str) -> str:
    url = f"{_BASE_URL}/{_MODEL}:generateContent"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": _GENERATION_CONFIG,
    }
    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(url, headers=_make_headers(api_key), json=payload)
        if response.status_code != 200:
            try:
                msg = response.json()["error"]["message"]
            except Exception:
                msg = response.text
            _handle_error(response.status_code, msg)
        return _extract_text(response.json())


@retry(
    retry=retry_if_exception_type(HTTPException),
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=2, max=10),
    reraise=True,
)
async def generate_chat_response(history: list[dict], new_message: str, api_key: str) -> str:
    url = f"{_BASE_URL}/{_MODEL}:generateContent"

    contents = []
    for msg in history:
        role = "user" if msg["role"] == "user" else "model"
        contents.append({"role": role, "parts": [{"text": msg["content"]}]})
    contents.append({"role": "user", "parts": [{"text": new_message}]})

    payload = {
        "contents": contents,
        "generationConfig": _GENERATION_CONFIG,
    }
    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(url, headers=_make_headers(api_key), json=payload)
        if response.status_code != 200:
            try:
                msg = response.json()["error"]["message"]
            except Exception:
                msg = response.text
            _handle_error(response.status_code, msg)
        return _extract_text(response.json())
