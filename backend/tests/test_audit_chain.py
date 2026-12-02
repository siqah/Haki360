from sqlalchemy import select

from app.modules.audit.models import AuditEvent
from app.modules.audit.verify import verify_chain
from tests.conftest import auth_header, login


def test_hash_chain_and_tamper_detection(client, seeded):
    token = login(client, "ada.admin@haki360.co.ke")
    healthy = client.get("/api/v1/audit/verify", headers=auth_header(token))
    assert healthy.status_code == 200
    assert healthy.json()["valid"] is True
    assert healthy.json()["checked"] > 0

    event = seeded.scalars(select(AuditEvent).order_by(AuditEvent.id)).first()
    event.payload = {"tampered": True}
    seeded.commit()

    broken = verify_chain(seeded)
    assert broken["valid"] is False
    assert broken["broken_at"] == event.id
