from datetime import datetime

from app.db.base import utcnow
from app.modules.pulse.config import PulseThresholds, load_thresholds
from app.modules.pulse.rules import RULES, PulseCase
from app.modules.pulse.schemas import RiskResult

_NEXT = {
    "inactivity": "Contact the assignee and record an update, or reassign the case.",
    "unassigned": "Assign an investigator before the case ages further.",
    "overdue_task": "Clear or replan the overdue task.",
    "missing_consent": "Record complainant consent, or document why the case is proceeding without it.",
}


def score_case(
    case: PulseCase,
    *,
    thresholds: PulseThresholds | None = None,
    now: datetime | None = None,
) -> RiskResult:
    active = thresholds or load_thresholds()
    moment = now or utcnow()
    reasons = []
    for rule in RULES:
        hit = rule(case, active, moment)
        if hit is not None:
            reasons.append(hit)
    raw = sum(reason.weight for reason in reasons)
    return RiskResult(
        score=min(raw, 100),
        reasons=reasons,
        next_steps=[_NEXT[reason.rule] for reason in reasons],
    )
