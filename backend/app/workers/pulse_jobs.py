from sqlalchemy.orm import Session

from app.modules.pulse.service import PulseService


def run_pulse(db: Session, payload: dict) -> None:
    del payload
    PulseService(db).snapshot_open_cases()
