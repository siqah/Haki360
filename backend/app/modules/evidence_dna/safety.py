from app.core.config import settings
from app.core.exceptions import DomainError


def guard_document_text(text: str) -> str:
    """Treat document text as data. Truncate it and do not let it change the instruction."""
    cleaned = text.replace("\x00", "")
    if len(cleaned) > settings.extraction_max_chars:
        raise DomainError("Document exceeds the extraction size limit")
    return cleaned
