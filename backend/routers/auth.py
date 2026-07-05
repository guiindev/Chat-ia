from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_db
from backend.services.auth_service import register_user, authenticate_user, get_user_by_id, update_api_key
from backend.utils.security import get_current_user_id

router = APIRouter(prefix="/api/auth", tags=["Autenticação"])


class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    has_api_key: bool = False

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


class RegisterResponse(BaseModel):
    message: str
    user: UserResponse


class ApiKeyRequest(BaseModel):
    api_key: str


@router.post("/register", response_model=RegisterResponse, status_code=201)
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_db)):
    user = await register_user(db, name=body.name, email=body.email, password=body.password)
    return RegisterResponse(
        message="Cadastro realizado com sucesso.",
        user=UserResponse(
            id=user.id,
            name=user.name,
            email=user.email,
            has_api_key=bool(user.gemini_api_key),
        ),
    )


@router.post("/login", response_model=TokenResponse)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    result = await authenticate_user(db, email=form_data.username, password=form_data.password)
    return result


@router.get("/me", response_model=UserResponse)
async def get_me(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    user = await get_user_by_id(db, user_id)
    return UserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        has_api_key=bool(user.gemini_api_key),
    )


@router.patch("/api-key", response_model=UserResponse)
async def set_api_key(
    body: ApiKeyRequest,
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    user = await update_api_key(db, user_id, body.api_key)
    return UserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        has_api_key=bool(user.gemini_api_key),
    )
