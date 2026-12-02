from fastapi import APIRouter, Depends

from app.core.database import get_db
from app.core.permissions import require_staff
from app.modules.intake.schemas import EmailIntake, IntakeResult, PublicIntake, StaffIntake
from app.modules.intake.service import IntakeService

router = APIRouter(prefix="/intake", tags=["intake"])


@router.post("/public", response_model=IntakeResult, response_model_exclude_none=True, status_code=201)
def public_intake(payload: PublicIntake, db=Depends(get_db)):
    return IntakeService(db).submit_public(payload)


@router.post("/staff", response_model=IntakeResult, status_code=201)
def staff_intake(payload: StaffIntake, actor=Depends(require_staff), db=Depends(get_db)):
    return IntakeService(db).submit_staff(payload, actor=actor)


@router.post("/email", response_model=IntakeResult, status_code=201)
def email_intake(payload: EmailIntake, actor=Depends(require_staff), db=Depends(get_db)):
    return IntakeService(db).submit_email(payload, actor=actor)
