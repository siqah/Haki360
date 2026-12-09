from fastapi import APIRouter, Depends

from app.core.permissions import require_staff
from app.modules.triage.schemas import TriageFromSectionsRequest, TriageRequest, TriageResult
from app.modules.triage.service import TriageService

router = APIRouter(prefix="/triage", tags=["triage"])


@router.post("/analyze", response_model=TriageResult)
def analyze_triage(payload: TriageRequest, _actor=Depends(require_staff)):
    return TriageService().triage_text(payload)


@router.post("/analyze-sections", response_model=TriageResult)
def analyze_triage_sections(payload: TriageFromSectionsRequest, _actor=Depends(require_staff)):
    return TriageService().triage_sections(payload)
