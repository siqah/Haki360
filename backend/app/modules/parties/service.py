from sqlalchemy.orm import Session

from app.modules.audit.ledger import append
from app.modules.parties.models import Party
from app.modules.parties.repository import PartyRepository
from app.modules.parties.schemas import PartyCreate, PartyRead


def to_read(party: Party, *, include_contact: bool) -> PartyRead:
    return PartyRead(
        id=party.id,
        case_id=party.case_id,
        role=party.role,
        full_name="Anonymous" if party.is_anonymous and not include_contact else party.full_name,
        contact=party.contact if include_contact else "",
        consent_given=party.consent_given,
        is_anonymous=party.is_anonymous,
        user_id=party.user_id if include_contact else None,
    )


class PartyService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = PartyRepository(db)

    def list_for_case(self, case_id: str) -> list[Party]:
        return self.repo.list_for_case(case_id)

    def user_is_party(self, case_id: str, user_id: str) -> bool:
        return self.repo.user_is_party(case_id, user_id)

    def case_ids_for_user(self, user_id: str) -> list[str]:
        return self.repo.case_ids_for_user(user_id)

    def complainant_case_ids(self, contact: str) -> list[str]:
        return self.repo.complainant_case_ids(contact)

    def consent_for_case(self, case_id: str) -> bool | None:
        return self.repo.consent_for_case(case_id)

    def add_party(self, case_id: str, payload: PartyCreate, *, actor_id: str | None) -> Party:
        party = Party(
            case_id=case_id,
            user_id=payload.user_id,
            role=payload.role,
            full_name=payload.full_name,
            contact=payload.contact.strip().lower(),
            consent_given=payload.consent_given,
            is_anonymous=payload.is_anonymous,
        )
        self.repo.add(party)
        append(
            self.db,
            actor_id=actor_id,
            action="party.added",
            entity_type="case",
            entity_id=case_id,
            payload={"party_id": party.id, "role": party.role},
        )
        return party
