from fastapi import APIRouter, Depends

from app.core.database import get_db
from app.core.permissions import get_current_user
from app.modules.auth.schemas import LoginRequest, MeResponse, RefreshRequest, TokenPair
from app.modules.auth.service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenPair)
def login(payload: LoginRequest, db=Depends(get_db)):
    return AuthService(db).login(payload.email, payload.password)


@router.post("/refresh", response_model=TokenPair)
def refresh(payload: RefreshRequest, db=Depends(get_db)):
    return AuthService(db).refresh(payload.refresh_token)


@router.get("/me", response_model=MeResponse)
def me(actor=Depends(get_current_user), db=Depends(get_db)):
    return MeResponse(user=AuthService(db).me(actor))
