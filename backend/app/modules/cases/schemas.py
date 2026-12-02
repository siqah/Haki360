from datetime import datetime

from pydantic import BaseModel, Field


class CaseCreate(BaseModel):
    title: str = Field(min_length=3, max_length=300)
    summary: str = Field(min_length=1)
    public_summary: str = ""
    county: str = Field(min_length=2, max_length=80)
    category: str = Field(min_length=2, max_length=80)
    source: str = "staff"
    complainant_name: str = Field(min_length=1, max_length=200)
    complainant_contact: str = ""
    complainant_user_id: str | None = None
    consent_given: bool = False
    respondent_name: str | None = None


class TransitionRequest(BaseModel):
    status: str
    note: str = ""


class AssignRequest(BaseModel):
    assignee_id: str


class CasePartyView(BaseModel):
    id: str
    role: str
    full_name: str
    contact: str | None = None
    consent_given: bool


class CaseView(BaseModel):
    id: str
    reference: str
    title: str
    summary: str | None = None
    public_summary: str
    status: str
    county: str
    category: str
    source: str
    opened_at: datetime
    last_activity_at: datetime
    assignee_id: str | None = None
    internal_notes: str | None = None
    possible_duplicate_of_id: str | None = None
    parties: list[CasePartyView] = []
