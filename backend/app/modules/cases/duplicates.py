import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.cases.models import Case
from app.modules.parties.service import PartyService


def normalize_title(title: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", "", title.lower())).strip()


def find_duplicates(
    db: Session,
    *,
    title: str,
    county: str,
    category: str,
    complainant_contact: str | None,
) -> list[Case]:
    normalized = normalize_title(title)
    matches: dict[str, Case] = {}
    candidates = list(
        db.scalars(
            select(Case).where(
                Case.county == county,
                Case.category == category,
                Case.status.notin_(["draft", "rejected"]),
            )
        )
    )
    for case in candidates:
        if normalize_title(case.title) == normalized and normalized:
            matches[case.id] = case
    if complainant_contact:
        case_ids = PartyService(db).complainant_case_ids(complainant_contact)
        if case_ids:
            linked = list(db.scalars(select(Case).where(Case.id.in_(case_ids))))
            for case in linked:
                if case.category == category:
                    matches[case.id] = case
    return list(matches.values())
