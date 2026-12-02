from datetime import datetime

from pydantic import BaseModel


class PublicJourney(BaseModel):
    """Public tracker payload. Add a field here only when it is safe to show without a login."""

    reference: str
    milestone: str
    milestone_label: str
    public_summary: str
    county: str
    updated_at: datetime
