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


class ExtractionSuggestion(BaseModel):
    """Contract for Evidence DNA. Suggestions stay pending until a person accepts or corrects them."""

    id: str
    case_id: str
    evidence_id: str
    status: str
    model_version: str
    field: ExtractedField


class ReviewSuggestion(BaseModel):
    action: str = Field(pattern="^(accept|correct)$")
    value: str | None = None
