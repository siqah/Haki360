from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.parties.models import Party


class PartyRepository:
    def __init__(self, db: Session):
        self.db = db

    def add(self, party: Party) -> Party:
        self.db.add(party)
        self.db.flush()
        return party

    def list_for_case(self, case_id: str) -> list[Party]:
        stmt = select(Party).where(Party.case_id == case_id).order_by(Party.role)
        return list(self.db.scalars(stmt))

    def complainant_case_ids(self, contact: str) -> list[str]:
        stmt = select(Party.case_id).where(
            Party.role == "complainant",
            Party.contact == contact.strip().lower(),
        )
        return list(self.db.scalars(stmt))

    def case_ids_for_user(self, user_id: str) -> list[str]:
        stmt = select(Party.case_id).where(Party.user_id == user_id)
        return list(self.db.scalars(stmt))

    def user_is_party(self, case_id: str, user_id: str) -> bool:
        stmt = select(Party.id).where(Party.case_id == case_id, Party.user_id == user_id)
        return self.db.scalars(stmt).first() is not None

    def consent_for_case(self, case_id: str) -> bool | None:
        parties = self.list_for_case(case_id)
        complainants = [party for party in parties if party.role == "complainant"]
        if not complainants:
            return None
        return all(party.consent_given for party in complainants)
