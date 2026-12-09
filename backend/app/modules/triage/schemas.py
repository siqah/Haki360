from pydantic import BaseModel, Field


class TriageCitation(BaseModel):
    source: str
    score: float = 0.0
    excerpt: str = ""


class TriageResult(BaseModel):
    advisory_only: bool = True
    category: str
    triage_level: str
    recommended_action: str
    confidence: float = Field(ge=0, le=1)
    explanation: str = ""
    reasons: list[str] = Field(default_factory=list)
    missing_information_flags: list[str] = Field(default_factory=list)
    evidence_citations: list[TriageCitation] = Field(default_factory=list)
    legal_citations: list[TriageCitation] = Field(default_factory=list)


class TriageRequest(BaseModel):
    submission_stream: str = Field(min_length=1, description="Plain-text submission stream for the triage model.")


class TriageSection(BaseModel):
    source: str | None = None
    text: str = Field(min_length=1)


class TriageFromSectionsRequest(BaseModel):
    sections: list[TriageSection] = Field(min_length=1)
