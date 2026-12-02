from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError
from app.core.security import hash_password
from app.modules.audit.ledger import append
from app.modules.users.models import User
from app.modules.users.repository import UserRepository
from app.modules.users.schemas import UserCreate, UserRead


def to_read(user: User) -> UserRead:
    return UserRead(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role.name,
        unit_code=user.unit.code if user.unit else None,
        is_active=user.is_active,
    )


class UserService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = UserRepository(db)

    def get_by_id(self, user_id: str) -> User | None:
        return self.repo.get(user_id)

    def get_by_email(self, email: str) -> User | None:
        return self.repo.get_by_email(email)

    def require(self, user_id: str) -> User:
        user = self.repo.get(user_id)
        if user is None:
            raise NotFoundError("User not found")
        return user

    def list_officers(self) -> list[User]:
        return self.repo.list_by_roles(["investigator", "supervisor"])

    def list_users(self, *, offset: int, limit: int) -> tuple[list[UserRead], int]:
        rows, total = self.repo.list_users(offset=offset, limit=limit)
        return [to_read(row) for row in rows], total

    def create_user(self, payload: UserCreate, *, actor_id: str | None) -> UserRead:
        if self.repo.get_by_email(payload.email):
            raise ConflictError("A user with that email already exists")
        role = self.repo.get_role(payload.role_name)
        if role is None:
            raise NotFoundError("Role not found")
        unit_id = None
        if payload.unit_code:
            unit = self.repo.get_unit(payload.unit_code)
            if unit is None:
                raise NotFoundError("Unit not found")
            unit_id = unit.id
        user = User(
            email=str(payload.email).lower(),
            full_name=payload.full_name,
            hashed_password=hash_password(payload.password),
            role_id=role.id,
            unit_id=unit_id,
        )
        self.repo.add(user)
        append(
            self.db,
            actor_id=actor_id,
            action="user.created",
            entity_type="user",
            entity_id=user.id,
            payload={"email": user.email, "role": role.name},
        )
        self.db.flush()
        created = self.repo.get(user.id)
        return to_read(created)
