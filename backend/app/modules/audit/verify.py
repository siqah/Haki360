from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.audit.ledger import GENESIS, chain_hash, event_material
from app.modules.audit.models import AuditEvent


def verify_chain(db: Session) -> dict:
    rows = list(db.scalars(select(AuditEvent).order_by(AuditEvent.id.asc())))
    previous = GENESIS
    for row in rows:
        if row.previous_hash != previous:
            return {"valid": False, "checked": row.id, "broken_at": row.id}
        material = event_material(
            event_id=row.event_id,
            actor_id=row.actor_id,
            action=row.action,
            entity_type=row.entity_type,
            entity_id=row.entity_id,
            payload=row.payload or {},
            created_at_canonical=row.created_at_canonical,
        )
        expected = chain_hash(previous, material)
        if expected != row.event_hash:
            return {"valid": False, "checked": row.id, "broken_at": row.id}
        previous = row.event_hash
    return {"valid": True, "checked": len(rows), "broken_at": None}
