from __future__ import annotations

from app.core.exceptions import DomainError
from app.modules.triage.adapter import HfTriageAdapter, format_stream
from app.modules.triage.schemas import TriageFromSectionsRequest, TriageRequest, TriageResult


class TriageService:
    def __init__(self, adapter: HfTriageAdapter | None = None):
        self.adapter = adapter or HfTriageAdapter()

    def triage_text(self, payload: TriageRequest) -> TriageResult:
        text = payload.submission_stream.strip()
        if not text:
            raise DomainError("submission_stream is required")
        try:
            raw = self.adapter.predict(text)
        except Exception as exc:
            raise DomainError(f"Triage model request failed: {exc}") from exc
        try:
            return TriageResult.model_validate(raw)
        except Exception as exc:
            raise DomainError(f"Triage model returned invalid response: {exc}") from exc

    def triage_sections(self, payload: TriageFromSectionsRequest) -> TriageResult:
        stream = format_stream([(s.source, s.text) for s in payload.sections])
        return self.triage_text(TriageRequest(submission_stream=stream))
