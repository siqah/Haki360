from app.modules.evidence_dna.schemas import Citation


def cite(chunk_id: str, start: int, end: int, quote: str) -> Citation:
    return Citation(chunk_id=chunk_id, start_offset=start, end_offset=end, quote=quote)
