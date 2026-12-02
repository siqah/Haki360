from datetime import datetime

from pydantic import BaseModel


class EvidenceRead(BaseModel):
    id: str
    case_id: str
    filename: str
    content_type: str
    size_bytes: int
    checksum_sha256: str
    access_class: str
    validation_status: str
    created_at: datetime
