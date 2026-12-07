from fastapi import APIRouter, Depends
from sqlalchemy import select

from app.core.database import get_db
from app.core.permissions import require_staff
from app.modules.audit.models import AuditEvent
from app.modules.audit.verify import verify_chain

router = APIRouter(prefix="/audit", tags=["audit"])


@router.get("/verify")
def verify(actor=Depends(require_staff), db=Depends(get_db)):
    return verify_chain(db)


@router.get("/events")
def list_events(
    limit: int = 50,
    actor=Depends(require_staff),
    db=Depends(get_db),
):
    rows = list(
        db.scalars(select(AuditEvent).order_by(AuditEvent.id.desc()).limit(min(limit, 200)))
    )
    case_links = {
        (row.entity_type, row.entity_id): row.payload["case_id"]
        for row in rows
        if row.payload and row.payload.get("case_id")
    }
    return [
        {
            "id": row.id,
            "event_id": row.event_id,
            "actor_id": row.actor_id,
            "action": row.action,
            "entity_type": row.entity_type,
            "entity_id": row.entity_id,
            "case_id": row.entity_id if row.entity_type == "case" else case_links.get(
                (row.entity_type, row.entity_id)
            ),
            "previous_hash": row.previous_hash,
            "event_hash": row.event_hash,
            "created_at": row.created_at_canonical,
        }
        for row in rows
    ]
