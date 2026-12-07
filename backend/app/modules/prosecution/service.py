from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, NotFoundError
from app.core.permissions import is_staff
from app.db.base import utcnow
from app.modules.audit.ledger import append
from app.modules.cases.service import CaseService
from app.modules.prosecution.models import STATUSES, ProsecutionFile
from app.modules.prosecution.repository import ProsecutionRepository
from app.modules.prosecution.schemas import (
    ProsecutionFileCreate,
    ProsecutionFileRead,
    ProsecutionFileUpdate,
)
from app.modules.users.service import UserService


def to_read(row: ProsecutionFile) -> ProsecutionFileRead:
    return ProsecutionFileRead(
        id=row.id,
        case_id=row.case_id,
        charge=row.charge,
        court=row.court,
        file_number=row.file_number,
        prosecutor_id=row.prosecutor_id,
        status=row.status,
        filed_at=row.filed_at,
        next_hearing_at=row.next_hearing_at,
        notes=row.notes,
        created_by_id=row.created_by_id,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


class ProsecutionService:
    """Track charges, court filings, hearings, and tribunal outcomes for a case."""

    def __init__(self, db: Session):
        self.db = db
        self.repo = ProsecutionRepository(db)
        self.cases = CaseService(db)
        self.users = UserService(db)

    def list_for_case(self, case_id: str, actor) -> list[ProsecutionFileRead]:
        self._require_staff(actor)
        self.cases.get_for_actor(case_id, actor)
        return [to_read(row) for row in self.repo.list_for_case(case_id)]

    def create(self, case_id: str, payload: ProsecutionFileCreate, *, actor) -> ProsecutionFileRead:
        self._require_staff(actor)
        case = self.cases.get_for_actor(case_id, actor)
        if payload.prosecutor_id:
            self.users.require(payload.prosecutor_id)
        row = ProsecutionFile(
            case_id=case.id,
            charge=payload.charge.strip(),
            court=payload.court.strip(),
            file_number=payload.file_number.strip(),
            prosecutor_id=payload.prosecutor_id,
            status="filed" if payload.filed_at else "prepared",
            filed_at=payload.filed_at,
            next_hearing_at=payload.next_hearing_at,
            notes=payload.notes.strip(),
            created_by_id=actor.id,
        )
        self.repo.add(row)
        append(
            self.db,
            actor_id=actor.id,
            action="prosecution.created",
            entity_type="prosecution_file",
            entity_id=row.id,
            payload={"case_id": case.id, "charge": row.charge, "status": row.status},
        )
        return to_read(row)

    def update(
        self, file_id: str, payload: ProsecutionFileUpdate, *, actor
    ) -> ProsecutionFileRead:
        self._require_staff(actor)
        row = self.repo.get(file_id)
        if row is None:
            raise NotFoundError("Prosecution file not found")
        self.cases.get_for_actor(row.case_id, actor)

        changed = payload.model_fields_set
        if "charge" in changed and payload.charge is not None:
            row.charge = payload.charge.strip()
        if "court" in changed and payload.court is not None:
            row.court = payload.court.strip()
        if "file_number" in changed and payload.file_number is not None:
            row.file_number = payload.file_number.strip()
        if "prosecutor_id" in changed:
            if payload.prosecutor_id:
                self.users.require(payload.prosecutor_id)
            row.prosecutor_id = payload.prosecutor_id
        if "status" in changed and payload.status is not None:
            if payload.status not in STATUSES:
                raise ForbiddenError("Unknown prosecution status")
            row.status = payload.status
            if payload.status == "filed" and row.filed_at is None:
                row.filed_at = utcnow()
        if "filed_at" in changed:
            row.filed_at = payload.filed_at
        if "next_hearing_at" in changed:
            row.next_hearing_at = payload.next_hearing_at
        if "notes" in changed and payload.notes is not None:
            row.notes = payload.notes.strip()

        row.updated_at = utcnow()
        self.db.flush()
        append(
            self.db,
            actor_id=actor.id,
            action="prosecution.updated",
            entity_type="prosecution_file",
            entity_id=row.id,
            payload={"case_id": row.case_id, "status": row.status, "fields": sorted(changed)},
        )
        return to_read(row)

    @staticmethod
    def _require_staff(actor) -> None:
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
