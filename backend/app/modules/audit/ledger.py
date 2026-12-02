import hashlib
import json
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.base import new_id, utcnow
from app.modules.audit.models import AuditEvent

GENESIS = "0" * 64


def canonical_timestamp(moment: datetime) -> str:
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=timezone.utc)
    return moment.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%fZ")


def event_material(
    *,
    event_id: str,
    actor_id: str | None,
    action: str,
    entity_type: str,
    entity_id: str,
    payload: dict,
    created_at_canonical: str,
) -> str:
    body = {
        "event_id": event_id,
        "actor_id": actor_id,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "payload": payload,
        "created_at": created_at_canonical,
    }
    return json.dumps(body, sort_keys=True, separators=(",", ":"), default=str)


def chain_hash(previous_hash: str, material: str) -> str:
    return hashlib.sha256(f"{previous_hash}|{material}".encode()).hexdigest()


def append(
    db: Session,
    *,
    actor_id: str | None,
    action: str,
    entity_type: str,
    entity_id: str,
    payload: dict | None = None,
) -> AuditEvent:
    """Append one Integrity Ledger event. Caller commits the transaction."""
    stmt = select(AuditEvent).order_by(AuditEvent.id.desc()).limit(1)
    if db.get_bind().dialect.name != "sqlite":
        stmt = stmt.with_for_update()
    last = db.scalars(stmt).first()
    previous = last.event_hash if last else GENESIS
    moment = utcnow()
    stamp = canonical_timestamp(moment)
    event_id = new_id()
    body = payload or {}
    material = event_material(
        event_id=event_id,
        actor_id=actor_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        payload=body,
        created_at_canonical=stamp,
    )
    row = AuditEvent(
        event_id=event_id,
        actor_id=actor_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        payload=body,
        previous_hash=previous,
        event_hash=chain_hash(previous, material),
        created_at=moment,
        created_at_canonical=stamp,
    )
    db.add(row)
    db.flush()
    return row
