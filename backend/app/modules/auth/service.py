from sqlalchemy.orm import Session

from app.core.exceptions import UnauthorizedError
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)
from app.modules.audit.ledger import append
from app.modules.auth.schemas import TokenPair
from app.modules.users.service import UserService, to_read


class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.users = UserService(db)

    def login(self, email: str, password: str) -> TokenPair:
        user = self.users.get_by_email(email)
        if user is None or not user.is_active or not verify_password(password, user.hashed_password):
            raise UnauthorizedError("Incorrect email or password")
        append(
            self.db,
            actor_id=user.id,
            action="auth.login",
            entity_type="user",
            entity_id=user.id,
            payload={"email": user.email},
        )
        return TokenPair(
            access_token=create_access_token(user.id),
            refresh_token=create_refresh_token(user.id),
        )

    def refresh(self, refresh_token: str) -> TokenPair:
        user_id = decode_token(refresh_token, "refresh")
        user = self.users.get_by_id(user_id)
        if user is None or not user.is_active:
            raise UnauthorizedError("Invalid or expired token")
        return TokenPair(
            access_token=create_access_token(user.id),
            refresh_token=create_refresh_token(user.id),
        )

    def me(self, user):
        return to_read(user)
