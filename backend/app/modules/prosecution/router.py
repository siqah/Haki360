from fastapi import APIRouter, Depends

from app.core.database import get_db
from app.core.permissions import require_roles, require_staff
from app.modules.prosecution.schemas import (
    ProsecutionFileCreate,
    ProsecutionFileRead,
    ProsecutionFileUpdate,
)
from app.modules.prosecution.service import ProsecutionService

router = APIRouter(tags=["prosecution"])


@router.get("/prosecution/status")
def status():
    return {
        "module": "prosecution",
        "ready": True,
        "detail": "Charges, court filings, hearings, and tribunal outcomes are tracked.",
    }


@router.get("/cases/{case_id}/prosecution", response_model=list[ProsecutionFileRead])
def list_prosecution(
    case_id: str,
    actor=Depends(require_staff),
    db=Depends(get_db),
):
    return ProsecutionService(db).list_for_case(case_id, actor)


@router.post(
    "/cases/{case_id}/prosecution",
    response_model=ProsecutionFileRead,
    status_code=201,
)
def create_prosecution(
    case_id: str,
    payload: ProsecutionFileCreate,
    actor=Depends(require_roles("supervisor", "investigator")),
    db=Depends(get_db),
):
    return ProsecutionService(db).create(case_id, payload, actor=actor)


@router.patch("/prosecution/{file_id}", response_model=ProsecutionFileRead)
def update_prosecution(
    file_id: str,
    payload: ProsecutionFileUpdate,
    actor=Depends(require_roles("supervisor", "investigator")),
    db=Depends(get_db),
):
    return ProsecutionService(db).update(file_id, payload, actor=actor)
