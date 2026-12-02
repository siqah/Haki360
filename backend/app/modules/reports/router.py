from fastapi import APIRouter, Depends

from app.core.database import get_db
from app.core.permissions import require_roles
from app.modules.cases.service import CaseService

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/counties")
def county_report(actor=Depends(require_roles("supervisor")), db=Depends(get_db)):
    return CaseService(db).county_status_counts()
