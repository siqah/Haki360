from sqlalchemy.orm import Session

from app.core.exceptions import DomainError
from app.modules.cases.schemas import CaseCreate
from app.modules.cases.service import CaseService
from app.modules.intake.schemas import EmailIntake, IntakeResult, PublicIntake, StaffIntake


class IntakeService:
    def __init__(self, db: Session):
        self.db = db
        self.cases = CaseService(db)

    def submit_public(self, payload: PublicIntake) -> IntakeResult:
        if not payload.consent_given:
            raise DomainError("Consent is required before a complaint can be filed")
        return self._open(
            CaseCreate(
                title=payload.title,
                summary=payload.summary,
                public_summary=payload.title,
                county=payload.county,
                category=payload.category,
                source="public",
                complainant_name=payload.complainant_name,
                complainant_contact=payload.complainant_contact,
                consent_given=True,
            ),
            actor=_PublicActor(),
        )

    def submit_staff(self, payload: StaffIntake, *, actor) -> IntakeResult:
        return self._open(
            CaseCreate(
                title=payload.title,
                summary=payload.summary,
                public_summary=payload.public_summary,
                county=payload.county,
                category=payload.category,
                source="staff",
                complainant_name=payload.complainant_name,
                complainant_contact=payload.complainant_contact,
                complainant_user_id=payload.complainant_user_id,
                consent_given=payload.consent_given,
                respondent_name=payload.respondent_name,
            ),
            actor=actor,
        )

    def submit_email(self, payload: EmailIntake, *, actor) -> IntakeResult:
        """Simulated email-to-case. A real mailbox adapter will call this later."""
        return self._open(
            CaseCreate(
                title=payload.subject,
                summary=payload.body,
                public_summary="A complaint received by email is being processed.",
                county=payload.county,
                category=payload.category,
                source="email",
                complainant_name=payload.sender,
                complainant_contact=str(payload.sender),
                consent_given=False,
            ),
            actor=actor,
        )

    def _open(self, payload: CaseCreate, *, actor) -> IntakeResult:
        case, duplicates = self.cases.create(payload, actor=actor)
        return IntakeResult(
            case=self.cases.serialize(case, actor),
            possible_duplicates=[item.reference for item in duplicates],
        )


class _PublicActor:
    """Marker for unauthenticated public intake. Not a staff principal."""

    id = None
    unit_id = None
    role = None
