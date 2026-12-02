import time

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal, get_engine
from app.db.base import utcnow
from app.workers.models import Job


def enqueue(db: Session, job_type: str, payload: dict) -> Job:
    job = Job(job_type=job_type, payload=payload, status="pending")
    db.add(job)
    db.flush()
    return job


def _handlers() -> dict:
    from app.workers.extraction_jobs import run_extraction
    from app.workers.notification_jobs import run_notification
    from app.workers.pulse_jobs import run_pulse

    return {
        "extraction.run": run_extraction,
        "notification.deliver": run_notification,
        "pulse.rescore": run_pulse,
    }


def process_once(db: Session) -> bool:
    job = db.scalars(
        select(Job).where(Job.status == "pending").order_by(Job.created_at).limit(1)
    ).first()
    if job is None:
        return False
    job.status = "running"
    job.attempts += 1
    job.updated_at = utcnow()
    db.flush()
    try:
        _handlers()[job.job_type](db, job.payload)
        job.status = "done"
        job.last_error = ""
    except Exception as exc:  # worker must record the failure and continue
        job.status = "failed"
        job.last_error = str(exc)
    job.updated_at = utcnow()
    db.flush()
    return True


def main() -> None:
    while True:
        db = SessionLocal(bind=get_engine())
        try:
            worked = process_once(db)
            db.commit()
        except Exception:
            db.rollback()
            worked = False
        finally:
            db.close()
        if not worked:
            time.sleep(2)


if __name__ == "__main__":
    main()
