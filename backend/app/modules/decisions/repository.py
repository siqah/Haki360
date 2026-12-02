from sqlalchemy.orm import Session

from app.modules.decisions.models import Decision


class DecisionRepository:
    def __init__(self, db: Session):
        self.db = db

    def add(self, decision: Decision) -> Decision:
        self.db.add(decision)
        self.db.flush()
        return decision
