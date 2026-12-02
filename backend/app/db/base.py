from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy.orm import DeclarativeBase


def new_id() -> str:
    return str(uuid4())


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


def import_models() -> None:
    """Import every model so Alembic and create_all see the full metadata."""
    from app.modules.audit import models as audit_models  # noqa: F401
    from app.modules.cases import models as case_models  # noqa: F401
    from app.modules.decisions import models as decision_models  # noqa: F401
    from app.modules.evidence import models as evidence_models  # noqa: F401
    from app.modules.evidence_dna import models as dna_models  # noqa: F401
    from app.modules.notifications import models as notification_models  # noqa: F401
    from app.modules.parties import models as party_models  # noqa: F401
    from app.modules.prosecution import models as prosecution_models  # noqa: F401
    from app.modules.pulse import models as pulse_models  # noqa: F401
    from app.modules.tasks import models as task_models  # noqa: F401
    from app.modules.users import models as user_models  # noqa: F401
    from app.workers import models as job_models  # noqa: F401
