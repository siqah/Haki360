from dataclasses import dataclass

from app.core.config import settings


@dataclass(frozen=True)
class PulseThresholds:
    inactivity_days: int
    inactivity_weight: int
    unassigned_weight: int
    overdue_task_weight: int
    missing_consent_weight: int


def load_thresholds() -> PulseThresholds:
    return PulseThresholds(
        inactivity_days=settings.pulse_inactivity_days,
        inactivity_weight=settings.pulse_inactivity_weight,
        unassigned_weight=settings.pulse_unassigned_weight,
        overdue_task_weight=settings.pulse_overdue_task_weight,
        missing_consent_weight=settings.pulse_missing_consent_weight,
    )
