"""Add indexes declared on the models."""

from alembic import op

revision = "0003_model_indexes"
down_revision = "0002_prosecution"
branch_labels = None
depends_on = None


INDEXES = (
    ("ix_cases_reference", "cases", ["reference"], True),
    ("ix_cases_county", "cases", ["county"], False),
    ("ix_cases_status", "cases", ["status"], False),
    ("ix_decisions_case_id", "decisions", ["case_id"], False),
    ("ix_evidence_chunks_evidence_id", "evidence_chunks", ["evidence_id"], False),
    ("ix_evidence_files_case_id", "evidence_files", ["case_id"], False),
    ("ix_extraction_suggestions_case_id", "extraction_suggestions", ["case_id"], False),
    ("ix_jobs_job_type", "jobs", ["job_type"], False),
    ("ix_jobs_status", "jobs", ["status"], False),
    ("ix_parties_case_id", "parties", ["case_id"], False),
    ("ix_risk_assessments_case_id", "risk_assessments", ["case_id"], False),
    ("ix_tasks_case_id", "tasks", ["case_id"], False),
    ("ix_users_email", "users", ["email"], True),
)


def upgrade() -> None:
    for name, table, columns, unique in INDEXES:
        op.create_index(name, table, columns, unique=unique)


def downgrade() -> None:
    for name, table, _columns, _unique in reversed(INDEXES):
        op.drop_index(name, table_name=table)
