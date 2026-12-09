from __future__ import annotations

from functools import lru_cache
from typing import Any

from app.core.config import settings


def format_stream(sections: list[tuple[str | None, str]]) -> str:
    blocks: list[str] = []
    for source, text in sections:
        clean = (text or "").strip()
        if not clean:
            continue
        if source:
            blocks.append(f"[SOURCE: {source}]\n{clean}")
        else:
            blocks.append(clean)
    return "\n\n".join(blocks)


@lru_cache(maxsize=1)
def _get_client():
    from gradio_client import Client  # imported lazily so app can boot without model deps until used

    return Client(settings.triage_model_space)


class HfTriageAdapter:
    def __init__(self, space: str | None = None, api_name: str | None = None):
        self.space = space or settings.triage_model_space
        self.api_name = api_name or settings.triage_model_api_name

    def predict(self, submission_stream: str) -> dict[str, Any]:
        if not settings.triage_model_enabled:
            raise RuntimeError("Triage model is disabled by configuration")
        client = _get_client()
        result = client.predict(
            submission_stream=submission_stream,
            api_name=self.api_name,
        )
        if not isinstance(result, dict):
            raise ValueError("Triage model returned an unexpected response type")
        return result
