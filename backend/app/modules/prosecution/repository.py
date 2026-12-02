from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.prosecution.models import ProsecutionFile


class ProsecutionRepository:
    def __init__(self, db: Session):
        self.db = db

    def add(self, row: ProsecutionFile) -> ProsecutionFile:
        self.db.add(row)
        self.db.flush()
        return row

    def get(self, file_id: str) -> ProsecutionFile | None:
        return self.db.get(ProsecutionFile, file_id)

    def list_for_case(self, case_id: str) -> list[ProsecutionFile]:
        stmt = (
            select(ProsecutionFile)
            .where(ProsecutionFile.case_id == case_id)
            .order_by(ProsecutionFile.created_at.desc())
        )
        return list(self.db.scalars(stmt))
