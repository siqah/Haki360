"""Add model foundation metadata to extraction suggestions."""

from alembic import op
import sqlalchemy as sa

revision = "0004_model_foundation_suggestion_metadata"
down_revision = "0003_model_indexes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "extraction_suggestions",
        sa.Column("model_name", sa.String(length=80), nullable=False, server_default="mock-evidence-dna"),
    )
    op.add_column(
        "extraction_suggestions",
        sa.Column("warnings", sa.Text(), nullable=False, server_default="[]"),
    )
    op.add_column(
        "extraction_suggestions",
        sa.Column("error", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("extraction_suggestions", "error")
    op.drop_column("extraction_suggestions", "warnings")
    op.drop_column("extraction_suggestions", "model_name")
