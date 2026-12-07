from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, NotFoundError
from app.core.permissions import is_staff
from app.db.base import utcnow
from app.modules.audit.ledger import append
from app.modules.cases.duplicates import find_duplicates
from app.modules.cases.models import Case
from app.modules.cases.reference import next_reference
from app.modules.cases.repository import CaseRepository
from app.modules.cases.schemas import AssignRequest, CaseCreate, CasePartyView, CaseView
from app.modules.cases.state_machine import ASSIGNED, SCREENING, assert_transition
from app.modules.parties.schemas import PartyCreate
from app.modules.parties.service import PartyService
from app.modules.users.service import UserService


class CaseService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = CaseRepository(db)
        self.parties = PartyService(db)
        self.users = UserService(db)

    def get_for_actor(self, case_id: str, actor) -> Case:
        case = self.repo.get(case_id)
        if case is None or not self._can_view(case, actor):
            raise NotFoundError("Case not found")
        return case

    def get_by_reference(self, reference: str) -> Case | None:
        return self.repo.get_by_reference(reference)

    def list_open(self) -> list[Case]:
        stmt = select(Case).where(
            Case.status.in_(
                ["submitted", "screening", "assigned", "investigating", "pending_decision"]
            )
        )
        return list(self.db.scalars(stmt))

    def open_assignment_counts(self) -> dict[str, int]:
        rows = self.db.execute(
            select(Case.assignee_id, func.count())
            .where(
                Case.status.in_(
                    ["submitted", "screening", "assigned", "investigating", "pending_decision"]
                ),
                Case.assignee_id.is_not(None),
            )
            .group_by(Case.assignee_id)
        ).all()
        return {assignee_id: int(count) for assignee_id, count in rows}

    def assignment_snapshot(self) -> list[tuple[str, str | None]]:
        rows = self.db.execute(select(Case.id, Case.assignee_id).order_by(Case.id)).all()
        return [(case_id, assignee_id) for case_id, assignee_id in rows]

    def county_status_counts(self) -> list[dict]:
        rows = self.db.execute(
            select(Case.county, Case.status, func.count())
            .group_by(Case.county, Case.status)
            .order_by(Case.county)
        ).all()
        return [
            {"county": county, "status": status, "count": int(count)}
            for county, status, count in rows
        ]

    def list_for_actor(
        self, actor, *, offset: int, limit: int, search: str = "", status: str = "",
        county: str = "", category: str = "", assignee_id: str = "",
    ) -> tuple[list[CaseView], int]:
        stmt = self._visible_query(actor)
        if search:
            stmt = stmt.where(or_(
                Case.reference.icontains(search, autoescape=True),
                Case.title.icontains(search, autoescape=True),
            ))
        if status:
            stmt = stmt.where(Case.status == status)
        if county:
            stmt = stmt.where(Case.county == county)
        if category:
            stmt = stmt.where(Case.category.icontains(category, autoescape=True))
        if assignee_id and is_staff(actor):
            assignee = None if assignee_id == "unassigned" else assignee_id
            stmt = stmt.where(Case.assignee_id == assignee)
        rows, total = self.repo.list_filtered(stmt, offset=offset, limit=limit)
        return [self.serialize(row, actor) for row in rows], total

    def create(self, payload: CaseCreate, *, actor) -> tuple[Case, list[Case]]:
        duplicates = find_duplicates(
            self.db,
            title=payload.title,
            county=payload.county,
            category=payload.category,
            complainant_contact=payload.complainant_contact or None,
        )
        case = Case(
            reference=next_reference(self.db),
            title=payload.title.strip(),
            summary=payload.summary.strip(),
            public_summary=payload.public_summary.strip() or payload.title.strip(),
            status="submitted",
            county=payload.county.strip(),
            category=payload.category.strip(),
            source=payload.source,
            unit_id=getattr(actor, "unit_id", None),
            created_by_id=getattr(actor, "id", None),
            possible_duplicate_of_id=duplicates[0].id if duplicates else None,
        )
        self.repo.add(case)
        self.parties.add_party(
            case.id,
            PartyCreate(
                role="complainant",
                full_name=payload.complainant_name,
                contact=payload.complainant_contact,
                consent_given=payload.consent_given,
                user_id=payload.complainant_user_id,
            ),
            actor_id=getattr(actor, "id", None),
        )
        if payload.respondent_name:
            self.parties.add_party(
                case.id,
                PartyCreate(role="respondent", full_name=payload.respondent_name, consent_given=False),
                actor_id=getattr(actor, "id", None),
            )
        append(
            self.db,
            actor_id=getattr(actor, "id", None),
            action="case.created",
            entity_type="case",
            entity_id=case.id,
            payload={
                "reference": case.reference,
                "status": case.status,
                "source": case.source,
                "possible_duplicate_of_id": case.possible_duplicate_of_id,
            },
        )
        return case, duplicates

    def change_status(self, case: Case, new_status: str, *, actor_id: str | None, note: str = "") -> Case:
        assert_transition(case.status, new_status)
        previous = case.status
        case.status = new_status
        case.last_activity_at = utcnow()
        case.updated_at = case.last_activity_at
        if note:
            case.internal_notes = (case.internal_notes + "\n" + note).strip()
        self.db.flush()
        append(
            self.db,
            actor_id=actor_id,
            action="case.status_changed",
            entity_type="case",
            entity_id=case.id,
            payload={"from": previous, "to": new_status},
        )
        return case

    def transition(self, case_id: str, new_status: str, *, actor, note: str = "") -> Case:
        case = self.get_for_actor(case_id, actor)
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
        return self.change_status(case, new_status, actor_id=actor.id, note=note)

    def assign(self, case_id: str, payload: AssignRequest, *, actor) -> Case:
        if not is_staff(actor):
            raise ForbiddenError("Staff access required")
        case = self.get_for_actor(case_id, actor)
        assignee = self.users.require(payload.assignee_id)
        if case.status == "submitted":
            self.change_status(case, SCREENING, actor_id=actor.id)
        if case.status == SCREENING:
            self.change_status(case, ASSIGNED, actor_id=actor.id)
        elif case.status not in {ASSIGNED, "investigating"}:
            raise ForbiddenError("This case cannot be assigned in its current status")
        case.assignee_id = assignee.id
        case.last_activity_at = utcnow()
        case.updated_at = case.last_activity_at
        self.db.flush()
        append(
            self.db,
            actor_id=actor.id,
            action="case.assigned",
            entity_type="case",
            entity_id=case.id,
            payload={"assignee_id": assignee.id},
        )
        return case

    def serialize(self, case: Case, actor) -> CaseView:
        staff = is_staff(actor)
        parties = [
            CasePartyView(
                id=party.id,
                role=party.role,
                full_name="Anonymous" if party.is_anonymous and not staff else party.full_name,
                contact=party.contact if staff else None,
                consent_given=party.consent_given,
            )
            for party in self.parties.list_for_case(case.id)
        ]
        return CaseView(
            id=case.id,
            reference=case.reference,
            title=case.title,
            summary=case.summary if staff else None,
            public_summary=case.public_summary,
            status=case.status,
            county=case.county,
            category=case.category,
            source=case.source,
            opened_at=case.opened_at,
            last_activity_at=case.last_activity_at,
            assignee_id=case.assignee_id if staff else None,
            internal_notes=case.internal_notes if staff else None,
            possible_duplicate_of_id=case.possible_duplicate_of_id if staff else None,
            parties=parties,
        )

    def _can_view(self, case: Case, actor) -> bool:
        role = actor.role.name if actor.role else ""
        if role in {"admin", "intake_officer"}:
            return True
        if role == "supervisor":
            return (
                actor.unit_id is None
                or case.unit_id == actor.unit_id
                or case.assignee_id == actor.id
            )
        if role == "investigator":
            return case.assignee_id == actor.id or (
                actor.unit_id is not None and case.unit_id == actor.unit_id
            )
        return self.parties.user_is_party(case.id, actor.id)

    def _visible_query(self, actor):
        role = actor.role.name if actor.role else ""
        if role in {"admin", "intake_officer"}:
            return self.repo.base_query()
        if role == "supervisor":
            if actor.unit_id is None:
                return self.repo.base_query()
            return self.repo.for_unit_or_assignee(actor.id, actor.unit_id)
        if role == "investigator":
            return self.repo.for_unit_or_assignee(actor.id, actor.unit_id)
        return self.repo.for_ids(self.parties.case_ids_for_user(actor.id))
