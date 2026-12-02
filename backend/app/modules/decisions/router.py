from fastapi import APIRouter, Depends

from app.core.database import get_db
from app.core.permissions import require_staff
from app.modules.decisions.schemas import DecisionCreate, DecisionRead
from app.modules.decisions.service import DecisionService

router = APIRouter(prefix="/cases/{case_id}/decisions", tags=["decisions"])


@router.post("", response_model=DecisionRead, status_code=201)
def record_decision(
    case_id: str,
    payload: DecisionCreate,
    actor=Depends(require_staff),
    db=Depends(get_db),
):
    return DecisionService(db).record(case_id, payload, actor=actor)
