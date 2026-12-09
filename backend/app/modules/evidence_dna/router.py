from fastapi import APIRouter, Depends

from app.core.database import get_db
from app.core.permissions import require_staff
from app.modules.evidence_dna.schemas import ExtractionJobRead, ExtractionSuggestion, ReviewSuggestion
from app.modules.evidence_dna.service import EvidenceDnaService

router = APIRouter(tags=["evidence-dna"])


@router.post(
    "/cases/{case_id}/evidence/{evidence_id}/extract",
    response_model=list[ExtractionSuggestion],
    status_code=201,
)
def extract(case_id: str, evidence_id: str, actor=Depends(require_staff), db=Depends(get_db)):
    return EvidenceDnaService(db).suggest(case_id, evidence_id, actor=actor)


@router.post(
    "/cases/{case_id}/evidence/{evidence_id}/extract/async",
    response_model=ExtractionJobRead,
    status_code=202,
)
def extract_async(case_id: str, evidence_id: str, actor=Depends(require_staff), db=Depends(get_db)):
    return EvidenceDnaService(db).enqueue_suggest(case_id, evidence_id, actor=actor)


@router.get("/cases/{case_id}/suggestions", response_model=list[ExtractionSuggestion])
def list_suggestions(case_id: str, actor=Depends(require_staff), db=Depends(get_db)):
    return EvidenceDnaService(db).list_for_case(case_id, actor)


@router.post("/suggestions/{suggestion_id}/review", response_model=ExtractionSuggestion)
def review_suggestion(
    suggestion_id: str,
    payload: ReviewSuggestion,
    actor=Depends(require_staff),
    db=Depends(get_db),
):
    return EvidenceDnaService(db).review(suggestion_id, payload, actor=actor)
