from collections.abc import Callable

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.database import get_db
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import decode_token
from app.modules.users.service import UserService

STAFF_ROLES = {"admin", "supervisor", "investigator", "intake_officer"}
_bearer = HTTPBearer(auto_error=False)


def is_staff(user) -> bool:
    return bool(user and user.role and user.role.name in STAFF_ROLES)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db=Depends(get_db),
):
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise UnauthorizedError("Authentication required")
    user_id = decode_token(credentials.credentials, "access")
    user = UserService(db).get_by_id(user_id)
    if user is None or not user.is_active:
        raise UnauthorizedError("Authentication required")
    return user


def require_roles(*roles: str) -> Callable:
    allowed = set(roles)

    def dependency(user=Depends(get_current_user)):
        role_name = user.role.name if user.role else ""
        if role_name != "admin" and role_name not in allowed:
            raise ForbiddenError("You do not have access to this action")
        return user

    return dependency


def require_staff(user=Depends(get_current_user)):
    if not is_staff(user):
        raise ForbiddenError("Staff access required")
    return user
