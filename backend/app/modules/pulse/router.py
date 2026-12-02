from fastapi import APIRouter, Depends

from app.core.database import get_db
from app.core.permissions import require_staff
from app.modules.pulse.schemas import RiskResult
from app.modules.pulse.service import PulseService

router = APIRouter(prefix="/pulse", tags=["pulse"])


@router.get("/cases/{case_id}", response_model=RiskResult)
def case_risk(case_id: str, actor=Depends(require_staff), db=Depends(get_db)):
    return PulseService(db).assess(case_id, actor)
