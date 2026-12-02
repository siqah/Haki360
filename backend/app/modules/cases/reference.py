from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.modules.cases.models import ReferenceCounter


def next_reference(db: Session, *, when: datetime | None = None) -> str:
    moment = when or datetime.now(timezone.utc)
    year = moment.year
    counter = db.get(ReferenceCounter, year)
    if counter is None:
        counter = ReferenceCounter(year=year, last_value=0)
        db.add(counter)
        db.flush()
    counter.last_value += 1
    db.flush()
    return f"HAKI-{year}-{counter.last_value:06d}"
