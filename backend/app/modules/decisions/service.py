from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError
from app.core.permissions import is_staff
from app.modules.audit.ledger import append
from app.modules.cases.service import CaseService
from app.modules.decisions.models import Decision
from app.modules.decisions.repository import DecisionRepository
from app.modules.decisions.schemas import DecisionCreate, DecisionRead


def to_read(decision: Decision) -> DecisionRead:
    return DecisionRead(
        id=decision.id,
        case_id=decision.case_id,
        decision_type=decision.decision_type,
        rationale=decision.rationale,
        status=decision.status,
        resulting_status=decision.resulting_status,
        decided_by_id=decision.decided_by_id,
        approved_by_id=decision.approved_by_id,
        created_at=decision.created_at,
    )


class DecisionService:
    """Staff decisions are the human gate. Pulse and extraction never call this."""

    def __init__(self, db: Session):
        self.db = db
        self.repo = DecisionRepository(db)
        self.cases = CaseService(db)

    def record(self, case_id: str, payload: DecisionCreate, *, actor) -> DecisionRead:
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
        role = actor.role.name if actor.role else ""
        if payload.approve and role not in {"admin", "supervisor"}:
            raise ForbiddenError("Supervisor sign-off is required to approve a decision")
        case = self.cases.get_for_actor(case_id, actor)
        status = "approved" if payload.approve else "proposed"
        decision = Decision(
            case_id=case.id,
            decision_type=payload.decision_type,
            rationale=payload.rationale,
            status=status,
            resulting_status=payload.resulting_status,
            decided_by_id=actor.id,
            approved_by_id=actor.id if payload.approve else None,
        )
        self.repo.add(decision)
        append(
            self.db,
            actor_id=actor.id,
            action="decision.recorded",
            entity_type="decision",
            entity_id=decision.id,
            payload={
                "case_id": case.id,
                "decision_type": decision.decision_type,
                "status": decision.status,
                "resulting_status": decision.resulting_status,
            },
        )
        if payload.approve and payload.resulting_status:
            self.cases.change_status(
                case,
                payload.resulting_status,
                actor_id=actor.id,
                note=payload.rationale,
            )
        return to_read(decision)
