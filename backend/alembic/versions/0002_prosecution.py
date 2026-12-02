"""Add prosecution files."""

from alembic import op
import sqlalchemy as sa

revision = "0002_prosecution"
down_revision = "0001_initial"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "prosecution_files",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("case_id", sa.String(36), sa.ForeignKey("cases.id"), nullable=False),
        sa.Column("charge", sa.String(300), nullable=False),
        sa.Column("court", sa.String(200), nullable=False),
        sa.Column("file_number", sa.String(80), nullable=False),
        sa.Column("prosecutor_id", sa.String(36), sa.ForeignKey("users.id")),
        sa.Column("status", sa.String(30), nullable=False),
        sa.Column("filed_at", sa.DateTime(timezone=True)),
        sa.Column("next_hearing_at", sa.DateTime(timezone=True)),
        sa.Column("notes", sa.Text, nullable=False),
        sa.Column("created_by_id", sa.String(36), sa.ForeignKey("users.id")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index(
        "ix_prosecution_files_case_id", "prosecution_files", ["case_id"]
    )
    op.create_index(
        "ix_prosecution_files_status", "prosecution_files", ["status"]
    )


def downgrade() -> None:
    op.drop_index("ix_prosecution_files_status", table_name="prosecution_files")
    op.drop_index("ix_prosecution_files_case_id", table_name="prosecution_files")
    op.drop_table("prosecution_files")
