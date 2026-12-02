from sqlalchemy.orm import Session

from app.modules.notifications.service import NotificationService


def run_notification(db: Session, payload: dict) -> None:
    NotificationService(db).deliver(payload["notification_id"])
