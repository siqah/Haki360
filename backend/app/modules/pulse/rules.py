from dataclasses import dataclass
from datetime import datetime, timezone

from app.modules.pulse.config import PulseThresholds
from app.modules.pulse.schemas import Reason

OPEN_STATUSES = {
    "submitted",
    "screening",
    "assigned",
    "investigating",
    "pending_decision",
}


@dataclass
class PulseCase:
    case_id: str
    status: str
    last_activity_at: datetime
    assignee_id: str | None
    has_overdue_task: bool
    complainant_consent: bool | None


def _days_inactive(moment: datetime, now: datetime) -> int:
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    return (now - moment).days


def inactivity(case: PulseCase, thresholds: PulseThresholds, now: datetime) -> Reason | None:
    if case.status not in OPEN_STATUSES:
        return None
    days = _days_inactive(case.last_activity_at, now)
    if days < thresholds.inactivity_days:
        return None
    return Reason(
        rule="inactivity",
        weight=thresholds.inactivity_weight,
        detail=f"No activity for {days} days",
        fields=["last_activity_at"],
    )


def unassigned(case: PulseCase, thresholds: PulseThresholds, now: datetime) -> Reason | None:
    del now
    if case.status not in OPEN_STATUSES or case.assignee_id:
        return None
    return Reason(
        rule="unassigned",
        weight=thresholds.unassigned_weight,
        detail="Open case has no assignee",
        fields=["assignee_id"],
    )


def overdue_task(case: PulseCase, thresholds: PulseThresholds, now: datetime) -> Reason | None:
    del now
    if not case.has_overdue_task:
        return None
    return Reason(
        rule="overdue_task",
        weight=thresholds.overdue_task_weight,
        detail="At least one task is past its due date",
        fields=["tasks.due_at"],
    )


def missing_consent(case: PulseCase, thresholds: PulseThresholds, now: datetime) -> Reason | None:
    del now
    if case.complainant_consent is not False:
        return None
    return Reason(
        rule="missing_consent",
        weight=thresholds.missing_consent_weight,
        detail="Complainant consent has not been recorded",
        fields=["parties.consent_given"],
    )


RULES = (inactivity, unassigned, overdue_task, missing_consent)
