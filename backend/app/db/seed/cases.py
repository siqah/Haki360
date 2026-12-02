from datetime import timedelta
from pathlib import Path

from sqlalchemy.orm import Session

from app.db.base import utcnow
from app.modules.audit.ledger import append
from app.modules.cases.models import Case, ReferenceCounter
from app.modules.evidence.service import EvidenceService
from app.modules.parties.schemas import PartyCreate
from app.modules.parties.service import PartyService

DEMO_REFERENCE = "HAKI-2026-000021"
COMPLAINANT_REFERENCE = "HAKI-2026-000002"
SECRET_NOTE = "INTERNAL-ONLY-WITNESS-NOTE"
PUBLIC_SUMMARY = "A land complaint is being reviewed."


def seed_cases(db: Session, users: dict) -> Case:
    year = utcnow().year
    db.add(ReferenceCounter(year=year, last_value=21))
    inactive_at = utcnow() - timedelta(days=21)
    ivy = users["ivy.investigator@haki360.co.ke"]
    demo = Case(
        reference=DEMO_REFERENCE,
        title="Inactive land boundary dispute",
        summary="The complainant says a boundary has been unresolved for months.",
        public_summary=PUBLIC_SUMMARY,
        internal_notes=SECRET_NOTE,
        status="investigating",
        county="Nairobi",
        category="land",
        source="staff",
        assignee_id=ivy.id,
        unit_id=ivy.unit_id,
        created_by_id=ivy.id,
        opened_at=inactive_at,
        last_activity_at=inactive_at,
        created_at=inactive_at,
        updated_at=inactive_at,
    )
    own = Case(
        reference=COMPLAINANT_REFERENCE,
        title="Delay in service delivery",
        summary="Cathy's own complaint about a delayed county service.",
        public_summary="A service complaint has been received.",
        internal_notes="Staff note about Cathy's file.",
        status="submitted",
        county="Mombasa",
        category="service",
        source="public",
        unit_id=ivy.unit_id,
        created_by_id=None,
    )
    db.add_all([demo, own])
    db.flush()
    parties = PartyService(db)
    cathy = users["cathy.complainant@haki360.co.ke"]
    parties.add_party(
        demo.id,
        PartyCreate(
            role="complainant",
            full_name="Amina Kariuki",
            contact="amina@example.com",
            consent_given=True,
        ),
        actor_id=ivy.id,
    )
    parties.add_party(
        own.id,
        PartyCreate(
            role="complainant",
            full_name="Cathy Complainant",
            contact="cathy.complainant@haki360.co.ke",
            consent_given=True,
            user_id=cathy.id,
        ),
        actor_id=None,
    )
    append(
        db,
        actor_id=ivy.id,
        action="case.seeded",
        entity_type="case",
        entity_id=demo.id,
        payload={"reference": demo.reference},
    )
    append(
        db,
        actor_id=None,
        action="case.seeded",
        entity_type="case",
        entity_id=own.id,
        payload={"reference": own.reference},
    )
    _seed_evidence(db, demo, ivy)
    return demo


def _seed_evidence(db: Session, case: Case, actor) -> None:
    path = Path(__file__).resolve().parent / "evidence" / "boundary-note.txt"
    EvidenceService(db).upload(
        case.id,
        filename=path.name,
        content_type="text/plain",
        content=path.read_bytes(),
        access_class="internal",
        actor=actor,
    )
