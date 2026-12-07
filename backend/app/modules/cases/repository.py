from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session

from app.modules.cases.models import Case


class CaseRepository:
    def __init__(self, db: Session):
        self.db = db

    def add(self, case: Case) -> Case:
        self.db.add(case)
        self.db.flush()
        return case

    def get(self, case_id: str) -> Case | None:
        return self.db.get(Case, case_id)

    def get_by_reference(self, reference: str) -> Case | None:
        stmt = select(Case).where(Case.reference == reference.strip())
        return self.db.scalars(stmt).first()

    def list_filtered(self, stmt: Select, *, offset: int, limit: int) -> tuple[list[Case], int]:
        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        rows = list(self.db.scalars(
            stmt.order_by(Case.opened_at.desc(), Case.id).offset(offset).limit(limit)
        ))
        return rows, int(total)

    def base_query(self) -> Select:
        return select(Case)

    def for_ids(self, case_ids: list[str]) -> Select:
        if not case_ids:
            return select(Case).where(Case.id == "")
        return select(Case).where(Case.id.in_(case_ids))

    def for_unit_or_assignee(self, user_id: str, unit_id: str | None) -> Select:
        if unit_id:
            return select(Case).where(or_(Case.assignee_id == user_id, Case.unit_id == unit_id))
        return select(Case).where(Case.assignee_id == user_id)
