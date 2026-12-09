# Model Foundation 9: Evaluation Baseline

Before connecting a real model, evaluate it against a small labeled baseline.

## Baseline approach
- **Current baseline:** deterministic/mock Evidence DNA extractor (`mock-evidence-dna`) + rule-based signals (Justice Pulse rules).
- **Comparison target:** real model adapter (same API contract).

## Evaluation dataset (start small)
Create an anonymized set of 20-50 evidence samples with expected fields:
- input text/document excerpt
- expected person/date/location/allegation/obligation values
- expected citation snippet/offset (when available)
- case context metadata (category/county)

Store as JSON fixtures (no real PII).

## Metrics
- **Field precision/recall** (per field type)
- **Reviewer acceptance rate** (accepted without correction)
- **Correction rate** (edited then accepted)
- **Reject rate**
- **Citation validity rate** (citation points to real source text)
- **Latency** (p50/p95)
- **Failure rate** (timeouts/invalid schema/model errors)

## Pass criteria for first real-model rollout
- >= 80% acceptance on key fields (person/date/location) on eval set
- >= 95% valid citations for accepted suggestions
- p95 < 15s (or async job used)
- 0 schema/contract violations
- Human review gate remains mandatory

## Rollout
1. Run offline evaluation on fixtures.
2. Shadow mode (store outputs, do not show).
3. Enable for staff test group (`AI_MODE=remote`, feature flag on).
4. Monitor acceptance/correction/failure rates.
