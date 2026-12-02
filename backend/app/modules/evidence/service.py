from sqlalchemy.orm import Session

from app.core.exceptions import DomainError, ForbiddenError, NotFoundError
from app.core.permissions import is_staff
from app.db.base import new_id
from app.modules.audit.ledger import append
from app.modules.cases.service import CaseService
from app.modules.evidence.models import EvidenceFile
from app.modules.evidence.repository import EvidenceRepository
from app.modules.evidence.schemas import EvidenceRead
from app.modules.evidence.storage import get_storage
from app.modules.evidence.validators import sha256_hex, validate_upload


def to_read(row: EvidenceFile) -> EvidenceRead:
    return EvidenceRead(
        id=row.id,
        case_id=row.case_id,
        filename=row.filename,
        content_type=row.content_type,
        size_bytes=row.size_bytes,
        checksum_sha256=row.checksum_sha256,
        access_class=row.access_class,
        validation_status=row.validation_status,
        created_at=row.created_at,
    )


class EvidenceService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = EvidenceRepository(db)
        self.cases = CaseService(db)
        self.storage = get_storage()

    def list_for_actor(self, case_id: str, actor) -> list[EvidenceRead]:
        self.cases.get_for_actor(case_id, actor)
        rows = self.repo.list_for_case(case_id)
        if not is_staff(actor):
            rows = [row for row in rows if row.access_class == "public"]
        return [to_read(row) for row in rows]

    def upload(
        self,
        case_id: str,
        *,
        filename: str,
        content_type: str,
        content: bytes,
        access_class: str,
        actor,
    ) -> EvidenceRead:
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
        if access_class not in {"public", "internal", "restricted"}:
            raise DomainError("access_class must be public, internal, or restricted")
        self.cases.get_for_actor(case_id, actor)
        scan = validate_upload(filename, content)
        evidence_id = new_id()
        key = f"{case_id}/{evidence_id}"
        self.storage.save(key, content)
        row = EvidenceFile(
            id=evidence_id,
            case_id=case_id,
            filename=filename,
            content_type=content_type or "application/octet-stream",
            size_bytes=len(content),
            checksum_sha256=sha256_hex(content),
            access_class=access_class,
            storage_key=key,
            uploaded_by_id=actor.id,
            validation_status="accepted",
            scan_engine=scan.engine,
        )
        self.repo.add(row)
        append(
            self.db,
            actor_id=actor.id,
            action="evidence.uploaded",
            entity_type="evidence",
            entity_id=row.id,
            payload={
                "case_id": case_id,
                "checksum_sha256": row.checksum_sha256,
                "access_class": access_class,
            },
        )
        return to_read(row)

    def require(self, evidence_id: str) -> EvidenceFile:
        row = self.repo.get(evidence_id)
        if row is None:
            raise NotFoundError("Evidence not found")
        return row

    def read_bytes(self, evidence_id: str) -> bytes:
        row = self.require(evidence_id)
        return self.storage.read(row.storage_key)
