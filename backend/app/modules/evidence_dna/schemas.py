from typing import Literal

from pydantic import BaseModel, Field


class Citation(BaseModel):
    chunk_id: str
    start_offset: int
    end_offset: int
    quote: str


class ExtractedField(BaseModel):
    field_name: str
    value: str
    citation: Citation
    confidence: float = Field(ge=0, le=1)


class ModelMetadata(BaseModel):
    """Stable metadata for any AI/model-generated output."""

    model_name: str = "mock-evidence-dna"
    model_version: str
    status: Literal["pending", "accepted", "rejected", "corrected", "failed"] = "pending"
    confidence: float | None = Field(default=None, ge=0, le=1)
    warnings: list[str] = Field(default_factory=list)
    error: str | None = None


class ExtractionSuggestion(BaseModel):
    """Contract for Evidence DNA. Suggestions stay pending until a person accepts or corrects them."""

    id: str
    case_id: str
    evidence_id: str
    status: str
    model_name: str = "mock-evidence-dna"
    model_version: str
    field: ExtractedField
    warnings: list[str] = Field(default_factory=list)
    error: str | None = None


class ExtractionResult(BaseModel):
    """Adapter/service contract returned by an extraction model before persistence."""

    model_name: str = "mock-evidence-dna"
    model_version: str
    fields: list[ExtractedField]
    warnings: list[str] = Field(default_factory=list)


class ReviewSuggestion(BaseModel):
    action: str = Field(pattern="^(accept|correct|reject)$")
    value: str | None = None
    reason: str | None = None

class ExtractionJobRead(BaseModel):
    id: str
    job_type: str
    status: str
    attempts: int
    last_error: str = ""

