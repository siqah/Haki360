from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.modules.audit.ledger import append
from app.modules.cases.service import CaseService
from app.integrations.registry import get_sms_email
from app.modules.notifications.models import Notification
from app.modules.notifications.schemas import NotificationCreate, NotificationRead
from app.modules.notifications.templates import render
from app.workers.queue import enqueue


def to_read(row: Notification) -> NotificationRead:
    return NotificationRead(
        id=row.id,
        case_id=row.case_id,
        template=row.template,
        channel=row.channel,
        recipient=row.recipient,
        body=row.body,
        status=row.status,
        provider_id=row.provider_id,
    )


class NotificationService:
    def __init__(self, db: Session):
        self.db = db

    def queue(self, case_id: str, payload: NotificationCreate, *, actor) -> NotificationRead:
        case = CaseService(self.db).get_for_actor(case_id, actor)
        body = render(
            payload.template,
            {"reference": case.reference, "milestone": payload.context.get("milestone", case.status)},
        )
        row = Notification(
            case_id=case.id,
            template=payload.template,
            channel=payload.channel,
            recipient=payload.recipient,
            body=body,
            status="queued",
        )
        self.db.add(row)
        self.db.flush()
        enqueue(self.db, "notification.deliver", {"notification_id": row.id})
        append(
            self.db,
            actor_id=actor.id,
            action="notification.queued",
            entity_type="notification",
            entity_id=row.id,
            payload={"case_id": case.id, "channel": row.channel, "template": row.template},
        )
        return to_read(row)

    def deliver(self, notification_id: str) -> None:
        row = self.db.get(Notification, notification_id)
        if row is None:
            raise NotFoundError("Notification not found")
        if row.status == "sent":
            return
        provider_id = get_sms_email().send(row.recipient, row.body, channel=row.channel)
        row.status = "sent"
        row.provider_id = provider_id
        self.db.flush()
        append(
            self.db,
            actor_id=None,
            action="notification.sent",
            entity_type="notification",
            entity_id=row.id,
            payload={"case_id": row.case_id, "provider_id": provider_id},
        )

    def list_for_case(self, case_id: str, *, actor) -> list[NotificationRead]:
        CaseService(self.db).get_for_actor(case_id, actor)
        rows = list(
            self.db.scalars(select(Notification).where(Notification.case_id == case_id))
        )
        return [to_read(row) for row in rows]
