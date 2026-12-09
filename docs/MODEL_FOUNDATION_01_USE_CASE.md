# Model Foundation 1: Use Case & Success Metrics

## Selected first use case (build first): Evidence DNA Extraction

**Why this first:** HAKI 360 already has the Evidence DNA module (extract/review endpoints), a mock extraction service, suggestion review flow, and case/evidence records. This makes it the safest place to plug a real model without inventing a new product flow.

## Problem
Investigators manually read evidence documents/messages and extract key facts for a case. This is slow, inconsistent, and easy to miss important details (names, dates, locations, allegations, obligations).

## Goal
Provide AI-assisted extraction suggestions from case evidence, with citations/confidence, for human review. The model **suggests**; staff decide.

## Users / workflow
- Investigator/admin opens a case evidence item.
- Clicks **Extract**.
- Backend generates structured suggestions.
- Staff reviews each suggestion: accept / reject / correct.
- Accepted/corrected values are saved as case intelligence with audit trail.

## Inputs (model payload)
- `case_id`, `evidence_id`
- Case context (minimal): title, summary/category/county, status (only what is needed)
- Evidence content: text/content type/filename/metadata (and extracted text for documents when available)
- Extraction schema/version (fields to extract)
- Request metadata: `request_id`, requested_by, requested_at

## Outputs (suggestion contract)
Each suggestion must include:
- `suggestion_id` (or stable key)
- `field` (e.g. person, date, location, allegation, obligation, summary)
- `value` (structured/text)
- `confidence` (0-1 or calibrated band)
- `citations` (evidence reference + snippet/offset/page where possible)
- `model_name`
- `model_version`
- `status` (`pending_review|accepted|rejected|corrected|failed`)
- `warnings` / `error` (optional)

## Human decision gate (mandatory)
- No auto-apply to case decisions.
- Staff must accept/reject/correct before suggestion becomes trusted case data.
- Original evidence is never overwritten.

## Fallback behavior
- If model times out/unavailable/invalid output:
  - return a clear domain error (`model_unavailable` / `model_timeout` / `model_invalid_output`)
  - do **not** corrupt stored data
  - allow retry
  - optional fallback to mock/rule-based extractor in non-production only (feature-flagged)

## Success metrics (acceptance criteria)
- **Field extraction quality:** >= 80% reviewer acceptance rate on key fields (person/date/location) in evaluation set.
- **Citation quality:** >= 95% of accepted suggestions have a valid evidence citation/snippet.
- **Latency:** p95 extraction response < 15s for typical text evidence (async job if longer).
- **Reliability:** < 2% failed extraction jobs (excluding invalid input).
- **Safety:** 100% of model outputs stored with model version + audit event; 100% require human review before acceptance.

## Non-goals (for this phase)
- No automatic case closure/decision.
- No autonomous legal advice.
- No training/fine-tuning pipeline yet (use adapter + evaluation first).

## Next foundation steps
2. Lock API/schema contracts
3. Add adapter interface + mock/remote selection
4. Persist model runs/suggestions
5. Complete review workflow
6. Add audit/traceability
7. Add async job handling/reliability
8. Add security/config/feature flags
9. Add evaluation baseline dataset/tests
