from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol

from app.core.config import settings
from app.modules.evidence_dna.llm_client import PROMPT, get_llm_client
from app.modules.evidence_dna.safety import guard_document_text


@dataclass
class ExtractionAdapterResult:
    model_name: str
    model_version: str
    prompt: str
    chunks: list[tuple[int, int, str]]
    fields: list[dict]
    warnings: list[str]


class ExtractionAdapter(Protocol):
    model_name: str

    def extract(self, raw_text: str) -> ExtractionAdapterResult: ...


def chunk_text(text: str, size: int = 800) -> list[tuple[int, int, str]]:
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + size, len(text))
        chunks.append((start, end, text[start:end]))
        start = end
    return chunks or [(0, 0, "")]


class MockExtractionAdapter:
    model_name = "mock-evidence-dna"

    def extract(self, raw_text: str) -> ExtractionAdapterResult:
        document = guard_document_text(raw_text)
        chunks = chunk_text(document)
        client = get_llm_client()
        fields = client.complete(document)
        return ExtractionAdapterResult(
            model_name=self.model_name,
            model_version=client.model_version,
            prompt=PROMPT,
            chunks=chunks,
            fields=fields,
            warnings=[],
        )


class RemoteExtractionAdapter:
    """Placeholder for a real model service. Wired by config; implemented in a later step."""

    model_name = "remote-evidence-dna"

    def __init__(self, base_url: str, timeout_seconds: int, api_key: str = ""):
        self.base_url = base_url.rstrip("/")
        self.timeout_seconds = timeout_seconds
        self.api_key = api_key

    def extract(self, raw_text: str) -> ExtractionAdapterResult:
        raise NotImplementedError(
            "Remote model adapter is configured but not connected yet. "
            "Set AI_MODE=mock until the model service is implemented."
        )


def get_extraction_adapter() -> ExtractionAdapter:
    mode = (settings.ai_mode or "mock").lower()
    if mode == "remote":
        return RemoteExtractionAdapter(
            base_url=settings.model_service_url,
            timeout_seconds=settings.model_timeout_seconds,
            api_key=settings.model_api_key,
        )
    # "mock" (default) and "local" currently use the safe local/mock adapter.
    return MockExtractionAdapter()
