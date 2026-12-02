from sqlalchemy.orm import Session

from app.modules.evidence_dna.service import EvidenceDnaService
from app.modules.users.service import UserService


def run_extraction(db: Session, payload: dict) -> None:
    actor = UserService(db).require(payload["actor_id"])
    EvidenceDnaService(db).suggest(payload["case_id"], payload["evidence_id"], actor=actor)
