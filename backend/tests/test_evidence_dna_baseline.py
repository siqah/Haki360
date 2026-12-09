from app.modules.evidence_dna.extraction import extract_fields


def test_evidence_dna_mock_baseline_returns_structured_fields():
    sample = (
        "Complainant Jane Wanjiru reported on 2026-03-01 in Nairobi County. "
        "The respondent failed to deliver services. Contact: jane@example.com."
    )
    model_version, prompt, chunks, fields = extract_fields(sample)

    assert model_version
    assert prompt
    assert chunks
    assert isinstance(fields, list)
    assert len(fields) >= 1
    # contract sanity: every field has required keys
    for field in fields:
        assert "field_name" in field
        assert "value" in field
        assert "confidence" in field
        assert 0 <= field["confidence"] <= 1
