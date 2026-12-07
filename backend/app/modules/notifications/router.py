from fastapi import APIRouter, Depends

from app.core.database import get_db
from app.core.permissions import require_staff
from app.modules.notifications.schemas import NotificationCreate, NotificationRead
from app.modules.notifications.service import NotificationService

router = APIRouter(tags=["notifications"])


@router.post(
    "/cases/{case_id}/notifications",
    response_model=NotificationRead,
    status_code=201,
)
def queue_notification(
    case_id: str,
    payload: NotificationCreate,
    actor=Depends(require_staff),
    db=Depends(get_db),
):
    return NotificationService(db).queue(case_id, payload, actor=actor)


@router.get("/cases/{case_id}/notifications", response_model=list[NotificationRead])
def list_notifications(case_id: str, actor=Depends(require_staff), db=Depends(get_db)):
    return NotificationService(db).list_for_case(case_id, actor=actor)
