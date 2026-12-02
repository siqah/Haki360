from datetime import datetime

from pydantic import BaseModel, EmailStr, Field

from app.modules.cases.schemas import CaseView


class PublicIntake(BaseModel):
    title: str = Field(min_length=3, max_length=300)
    summary: str = Field(min_length=1)
    county: str
    category: str
    complainant_name: str
    complainant_contact: str
    consent_given: bool


class StaffIntake(PublicIntake):
    public_summary: str = ""
    respondent_name: str | None = None
    complainant_user_id: str | None = None


class EmailIntake(BaseModel):
    sender: EmailStr
    subject: str = Field(min_length=3, max_length=300)
    body: str = Field(min_length=1)
    county: str = "Nairobi"
    category: str = "general"
    received_at: datetime | None = None


class IntakeResult(BaseModel):
    case: CaseView
    possible_duplicates: list[str]
