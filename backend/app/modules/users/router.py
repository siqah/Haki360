from fastapi import APIRouter, Depends, Query

from app.core.database import get_db
from app.core.pagination import Page
from app.core.permissions import require_roles
from app.modules.users.schemas import UserCreate, UserRead
from app.modules.users.service import UserService

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=Page[UserRead])
def list_users(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    actor=Depends(require_roles("supervisor", "intake_officer", "investigator")),
    db=Depends(get_db),
):
    items, total = UserService(db).list_users(offset=(page - 1) * page_size, limit=page_size)
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=UserRead, status_code=201)
def create_user(
    payload: UserCreate,
    actor=Depends(require_roles()),
    db=Depends(get_db),
):
    return UserService(db).create_user(payload, actor_id=actor.id)
