from app.modules.evidence_dna.llm_client import PROMPT, get_llm_client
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
    document = guard_document_text(raw_text)
    chunks = chunk_text(document)
    client = get_llm_client()
    fields = client.complete(document)
    return client.model_version, PROMPT, chunks, fields
