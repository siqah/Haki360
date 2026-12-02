from fastapi import APIRouter, Depends

from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.modules.cases.service import CaseService
from app.modules.journey.milestones import public_milestone
from app.modules.journey.schemas import PublicJourney

router = APIRouter(prefix="/journey", tags=["journey"])


@router.get("/{reference}", response_model=PublicJourney)
def track(reference: str, db=Depends(get_db)):
    case = CaseService(db).get_by_reference(reference)
    milestone = public_milestone(case.status) if case else None
    if case is None or milestone is None:
        raise NotFoundError("No public record matches that reference")
    return PublicJourney(
        reference=case.reference,
        milestone=milestone.key,
        milestone_label=milestone.label,
        public_summary=case.public_summary,
        county=case.county,
        updated_at=case.last_activity_at,
    )
