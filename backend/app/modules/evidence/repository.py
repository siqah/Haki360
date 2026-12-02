from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.evidence.models import EvidenceFile


class EvidenceRepository:
    def __init__(self, db: Session):
        self.db = db

    def add(self, row: EvidenceFile) -> EvidenceFile:
        self.db.add(row)
        self.db.flush()
        return row

    def get(self, evidence_id: str) -> EvidenceFile | None:
        return self.db.get(EvidenceFile, evidence_id)

    def list_for_case(self, case_id: str) -> list[EvidenceFile]:
        stmt = select(EvidenceFile).where(EvidenceFile.case_id == case_id)
        return list(self.db.scalars(stmt))
