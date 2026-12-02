from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.core.database import get_db
from app.core.permissions import get_current_user, require_staff
from app.modules.evidence.schemas import EvidenceRead
from app.modules.evidence.service import EvidenceService

router = APIRouter(prefix="/cases/{case_id}/evidence", tags=["evidence"])


@router.get("", response_model=list[EvidenceRead])
def list_evidence(case_id: str, actor=Depends(get_current_user), db=Depends(get_db)):
    return EvidenceService(db).list_for_actor(case_id, actor)


@router.post("", response_model=EvidenceRead, status_code=201)
async def upload_evidence(
    case_id: str,
    upload: UploadFile = File(...),
    access_class: str = Form(default="internal"),
    actor=Depends(require_staff),
    db=Depends(get_db),
):
    content = await upload.read()
    return EvidenceService(db).upload(
        case_id,
        filename=upload.filename or "upload.bin",
        content_type=upload.content_type or "application/octet-stream",
        content=content,
        access_class=access_class,
        actor=actor,
    )
