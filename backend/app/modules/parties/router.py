from fastapi import APIRouter, Depends

from app.core.database import get_db
from app.core.permissions import get_current_user, is_staff
from app.modules.cases.service import CaseService
from app.modules.parties.schemas import PartyCreate, PartyRead
from app.modules.parties.service import PartyService, to_read

router = APIRouter(prefix="/cases/{case_id}/parties", tags=["parties"])


@router.get("", response_model=list[PartyRead])
def list_parties(case_id: str, actor=Depends(get_current_user), db=Depends(get_db)):
    CaseService(db).get_for_actor(case_id, actor)
    parties = PartyService(db).list_for_case(case_id)
    return [to_read(party, include_contact=is_staff(actor)) for party in parties]


@router.post("", response_model=PartyRead, status_code=201)
def add_party(
    case_id: str,
    payload: PartyCreate,
    actor=Depends(get_current_user),
    db=Depends(get_db),
):
    if not is_staff(actor):
        from app.core.exceptions import ForbiddenError

        raise ForbiddenError("Staff access required")
    CaseService(db).get_for_actor(case_id, actor)
    party = PartyService(db).add_party(case_id, payload, actor_id=actor.id)
    return to_read(party, include_contact=True)
