from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError
from app.core.permissions import is_staff
from app.modules.cases.service import CaseService
from app.modules.parties.service import PartyService
from app.modules.pulse.engine import score_case
from app.modules.pulse.models import RiskAssessment
from app.modules.pulse.rules import PulseCase
from app.modules.pulse.schemas import RiskResult
from app.modules.tasks.service import TaskService


class PulseService:
    def __init__(self, db: Session):
        self.db = db
        self.cases = CaseService(db)

    def assess(self, case_id: str, actor) -> RiskResult:
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
        case = self.cases.get_for_actor(case_id, actor)
        return self.assess_model(case)

    def assess_model(self, case) -> RiskResult:
        overdue = TaskService(self.db).overdue_case_ids()
        consent = PartyService(self.db).consent_for_case(case.id)
        return score_case(
            PulseCase(
                case_id=case.id,
                status=case.status,
                last_activity_at=case.last_activity_at,
                assignee_id=case.assignee_id,
                has_overdue_task=case.id in overdue,
                complainant_consent=consent,
            )
        )

    def snapshot_open_cases(self) -> int:
        rows = self.cases.list_open()
        for case in rows:
            result = self.assess_model(case)
            self.db.add(
                RiskAssessment(
                    case_id=case.id,
                    score=result.score,
                    reasons=[reason.model_dump() for reason in result.reasons],
                    next_steps=result.next_steps,
                )
            )
        self.db.flush()
        return len(rows)
