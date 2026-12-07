from fastapi import APIRouter, Depends, Query

from app.core.database import get_db
from app.core.pagination import Page
from app.core.permissions import get_current_user, require_staff
from app.modules.cases.schemas import AssignRequest, CaseView, TransitionRequest
from app.modules.cases.service import CaseService

router = APIRouter(prefix="/cases", tags=["cases"])


@router.get("", response_model=Page[CaseView], response_model_exclude_none=True)
def list_cases(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str = Query(default="", max_length=300),
    status: str = Query(default="", max_length=40),
    county: str = Query(default="", max_length=80),
    category: str = Query(default="", max_length=80),
    assignee_id: str = Query(default="", max_length=36),
    actor=Depends(get_current_user),
    db=Depends(get_db),
):
    items, total = CaseService(db).list_for_actor(
        actor, offset=(page - 1) * page_size, limit=page_size,
        search=search.strip(), status=status, county=county,
        category=category.strip(), assignee_id=assignee_id,
    )
    return Page(items=items, total=total, page=page, page_size=page_size)


@router.get("/{case_id}", response_model=CaseView, response_model_exclude_none=True)
def get_case(case_id: str, actor=Depends(get_current_user), db=Depends(get_db)):
    service = CaseService(db)
    case = service.get_for_actor(case_id, actor)
    return service.serialize(case, actor)


@router.post("/{case_id}/transition", response_model=CaseView, response_model_exclude_none=True)
def transition_case(
    case_id: str,
    payload: TransitionRequest,
    actor=Depends(require_staff),
    db=Depends(get_db),
):
    service = CaseService(db)
    case = service.transition(case_id, payload.status, actor=actor, note=payload.note)
    return service.serialize(case, actor)


@router.post("/{case_id}/assign", response_model=CaseView, response_model_exclude_none=True)
def assign_case(
    case_id: str,
    payload: AssignRequest,
    actor=Depends(require_staff),
    db=Depends(get_db),
):
    service = CaseService(db)
    case = service.assign(case_id, payload, actor=actor)
    return service.serialize(case, actor)
