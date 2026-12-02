from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.modules.users.models import Role, Unit, User


class UserRepository:
    def __init__(self, db: Session):
        self.db = db

    def _load(self):
        return joinedload(User.role), joinedload(User.unit)

    def get(self, user_id: str) -> User | None:
        stmt = select(User).options(*self._load()).where(User.id == user_id)
        return self.db.scalars(stmt).first()

    def get_by_email(self, email: str) -> User | None:
        stmt = (
            select(User)
            .options(*self._load())
            .where(User.email == email.strip().lower())
        )
        return self.db.scalars(stmt).first()

    def list_by_roles(self, names: list[str]) -> list[User]:
        role_ids = select(Role.id).where(Role.name.in_(names))
        stmt = select(User).options(*self._load()).where(User.role_id.in_(role_ids))
        return list(self.db.scalars(stmt))

    def list_users(self, *, offset: int, limit: int) -> tuple[list[User], int]:
        stmt = select(User).options(*self._load()).order_by(User.full_name)
        rows = list(self.db.scalars(stmt.offset(offset).limit(limit)))
        total = len(list(self.db.scalars(select(User))))
        return rows, total

    def get_role(self, name: str) -> Role | None:
        return self.db.scalars(select(Role).where(Role.name == name)).first()

    def get_unit(self, code: str) -> Unit | None:
        return self.db.scalars(select(Unit).where(Unit.code == code)).first()

    def add(self, user: User) -> User:
        self.db.add(user)
        self.db.flush()
        return user
