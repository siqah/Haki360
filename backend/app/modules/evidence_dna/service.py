from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import ForbiddenError, NotFoundError
from app.core.permissions import is_staff
from app.modules.audit.ledger import append
from app.modules.cases.service import CaseService
from app.modules.evidence.service import EvidenceService
from app.modules.evidence_dna.citations import cite
from app.modules.evidence_dna.extraction import extract_fields
from app.modules.evidence_dna.models import EvidenceChunk, Suggestion
import json

from app.modules.evidence_dna.schemas import ExtractedField, ExtractionJobRead, ExtractionSuggestion, ReviewSuggestion
from app.workers.models import Job
from app.workers.queue import enqueue


class EvidenceDnaService:
    def __init__(self, db: Session):
        self.db = db

    def suggest(self, case_id: str, evidence_id: str, *, actor) -> list[ExtractionSuggestion]:
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
        if not settings.ai_extraction_enabled:
            raise ForbiddenError("AI extraction is disabled by configuration")
        CaseService(self.db).get_for_actor(case_id, actor)
        evidence = EvidenceService(self.db).require(evidence_id)
        if evidence.case_id != case_id:
            raise NotFoundError("Evidence not found")
        raw = EvidenceService(self.db).read_bytes(evidence_id)
        try:
            text = raw.decode("utf-8")
        except UnicodeDecodeError:
            text = raw.decode("utf-8", errors="replace")
        append(
            self.db,
            actor_id=actor.id,
            action="extraction.requested",
            entity_type="evidence",
            entity_id=evidence_id,
            payload={"case_id": case_id, "evidence_id": evidence_id},
        )
        try:
            model_version, prompt, chunks, fields = extract_fields(text)
            model_name = "mock-evidence-dna"
        except Exception as exc:
            append(
                self.db,
                actor_id=actor.id,
                action="extraction.failed",
                entity_type="evidence",
                entity_id=evidence_id,
                payload={"case_id": case_id, "evidence_id": evidence_id, "error": str(exc)},
            )
            raise
        stored_chunks = []
        for start, end, chunk in chunks:
            row = EvidenceChunk(
                evidence_id=evidence_id, text=chunk, start_offset=start, end_offset=end
            )
            self.db.add(row)
            stored_chunks.append(row)
        self.db.flush()
        suggestions = []
        for field in fields:
            chunk = _chunk_for(stored_chunks, field["start_offset"])
            suggestion = Suggestion(
                case_id=case_id,
                evidence_id=evidence_id,
                field_name=field["field_name"],
                value=field["value"],
                chunk_id=chunk.id,
                start_offset=field["start_offset"],
                end_offset=field["end_offset"],
                quote=field["quote"],
                confidence=field["confidence"],
                status="pending",
                model_name=model_name,
                model_version=model_version,
                prompt_log=prompt,
                warnings="[]",
                error=None,
            )
            self.db.add(suggestion)
            self.db.flush()
            append(
                self.db,
                actor_id=actor.id,
                action="extraction.suggested",
                entity_type="suggestion",
                entity_id=suggestion.id,
                payload={
                    "case_id": case_id,
                    "field_name": suggestion.field_name,
                    "model_name": model_name,
                    "model_version": model_version,
                },
            )
            suggestions.append(_to_schema(suggestion))
        return suggestions

    def review(self, suggestion_id: str, payload: ReviewSuggestion, *, actor) -> ExtractionSuggestion:
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
        suggestion = self.db.get(Suggestion, suggestion_id)
        if suggestion is None:
            raise NotFoundError("Suggestion not found")
        CaseService(self.db).get_for_actor(suggestion.case_id, actor)
        if payload.action == "correct":
            if not payload.value:
                raise ForbiddenError("A corrected value is required")
            suggestion.value = payload.value
            suggestion.status = "corrected"
        elif payload.action == "reject":
            suggestion.status = "rejected"
            if payload.reason:
                suggestion.error = payload.reason
        else:
            suggestion.status = "accepted"
        self.db.flush()
        append(
            self.db,
            actor_id=actor.id,
            action=f"extraction.{suggestion.status}",
            entity_type="suggestion",
            entity_id=suggestion.id,
            payload={
                "case_id": suggestion.case_id,
                "field_name": suggestion.field_name,
                "status": suggestion.status,
                "model_name": suggestion.model_name,
                "model_version": suggestion.model_version,
                "reviewed_by": actor.id,
            },
        )
        return _to_schema(suggestion)

    def list_for_case(self, case_id: str, actor) -> list[ExtractionSuggestion]:
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
        CaseService(self.db).get_for_actor(case_id, actor)
        rows = list(
            self.db.scalars(select(Suggestion).where(Suggestion.case_id == case_id))
        )
        return [_to_schema(row) for row in rows]

    def enqueue_suggest(self, case_id: str, evidence_id: str, *, actor) -> ExtractionJobRead:
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
        CaseService(self.db).get_for_actor(case_id, actor)
        evidence = EvidenceService(self.db).require(evidence_id)
        if evidence.case_id != case_id:
            raise NotFoundError("Evidence not found")
        existing = self.db.scalars(
            select(Job)
            .where(Job.job_type == "extraction.run", Job.status.in_(["pending", "running"]))
            .order_by(Job.created_at.desc())
        ).all()
        for job in existing:
            payload = job.payload or {}
            if payload.get("case_id") == case_id and payload.get("evidence_id") == evidence_id:
                return _job_to_schema(job)
        job = enqueue(self.db, "extraction.run", {
            "case_id": case_id,
            "evidence_id": evidence_id,
            "actor_id": actor.id,
        })
        append(
            self.db,
            actor_id=actor.id,
            action="extraction.queued",
            entity_type="evidence",
            entity_id=evidence_id,
            payload={"case_id": case_id, "evidence_id": evidence_id, "job_id": job.id},
        )
        return _job_to_schema(job)


def _chunk_for(chunks: list[EvidenceChunk], offset: int) -> EvidenceChunk:
    for chunk in chunks:
        if chunk.start_offset <= offset < chunk.end_offset or chunk.end_offset == chunk.start_offset:
            return chunk
    return chunks[0]


def _to_schema(suggestion: Suggestion) -> ExtractionSuggestion:
    return ExtractionSuggestion(
        id=suggestion.id,
        case_id=suggestion.case_id,
        evidence_id=suggestion.evidence_id,
        status=suggestion.status,
        model_name=getattr(suggestion, "model_name", "mock-evidence-dna") or "mock-evidence-dna",
        model_version=suggestion.model_version,
        field=ExtractedField(
            field_name=suggestion.field_name,
            value=suggestion.value,
            confidence=suggestion.confidence,
            citation=cite(
                suggestion.chunk_id,
                suggestion.start_offset,
                suggestion.end_offset,
                suggestion.quote,
            ),
        ),
        warnings=_load_warnings(getattr(suggestion, "warnings", "[]")),
        error=getattr(suggestion, "error", None),
    )


def _load_warnings(raw: str | None) -> list[str]:
    if not raw:
        return []
    try:
        value = json.loads(raw)
        return value if isinstance(value, list) else []
    except Exception:
        return []


def _job_to_schema(job: Job) -> ExtractionJobRead:
    return ExtractionJobRead(
        id=job.id,
        job_type=job.job_type,
        status=job.status,
        attempts=job.attempts,
        last_error=job.last_error or "",
    )
