from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.db.seed.cases import seed_cases
from app.db.seed.users import seed_users
from app.modules.audit.models import AuditEvent
from app.modules.cases.models import Case, ReferenceCounter
from app.modules.decisions.models import Decision
from app.modules.evidence.models import EvidenceFile
from app.modules.evidence_dna.models import EvidenceChunk, Suggestion
from app.modules.notifications.models import Notification
from app.modules.parties.models import Party
from app.modules.prosecution.models import ProsecutionFile
from app.modules.pulse.models import RiskAssessment
from app.modules.tasks.models import Task
from app.modules.users.models import Role, Unit, User
from app.workers.models import Job


def reset(db: Session) -> None:
    """Return the database to the known five-minute demo state."""
    for model in (
        Suggestion,
        EvidenceChunk,
        Job,
        Notification,
        RiskAssessment,
        Decision,
        ProsecutionFile,
        Task,
        EvidenceFile,
        Party,
        AuditEvent,
        Case,
        ReferenceCounter,
        User,
        Role,
        Unit,
    ):
        db.execute(delete(model))
    db.flush()
    users = seed_users(db)
    seed_cases(db, users)
    db.commit()
