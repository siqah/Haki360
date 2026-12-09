from app.modules.evidence_dna.adapter import get_extraction_adapter
from app.modules.evidence_dna.llm_client import PROMPT
from app.modules.evidence_dna.safety import guard_document_text


def chunk_text(text: str, size: int = 800) -> list[tuple[int, int, str]]:
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + size, len(text))
        chunks.append((start, end, text[start:end]))
        start = end
    return chunks or [(0, 0, "")]


def extract_fields(raw_text: str) -> tuple[str, str, list[tuple[int, int, str]], list[dict]]:
    """Backward-compatible wrapper used by the service.

    Returns (model_version, prompt, chunks, fields).
    """
    adapter = get_extraction_adapter()
    result = adapter.extract(raw_text)
    return result.model_version, result.prompt, result.chunks, result.fields
