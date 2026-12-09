# How AI Models Are Used in HAKI 360

This document explains the AI/model components in HAKI 360, how they are used in the workflow, and how they make work easier for staff and citizens.

## 1. AI principle in HAKI 360

HAKI 360 uses AI as **decision support**, not as an automatic decision-maker.

- AI outputs are **advisory/suggestions**.
- Staff review is required before important actions are accepted.
- Audit logs record model-related actions (requested, generated, failed, reviewed).
- Public/internal data boundaries are preserved (only safe data is exposed publicly).

## 2. Models/features used in the project

### A. ACC Triage Model (Hugging Face, connected)
**Model/Space:** `peterkariuk1/haki360-acc-triage` (Gradio endpoint `/triage_stream`)

**How it is connected**
- Frontend staff screen (`/triage`) collects a complaint/evidence text stream.
- Frontend calls backend: `POST /api/v1/triage/analyze`.
- Backend triage adapter calls the Hugging Face Space using `gradio_client` (server-side).
- Backend validates and returns a structured result to the frontend.

**What it receives (input)**
- `submission_stream` (plain text)
- Optional source-tagged sections (e.g. `[SOURCE: Mpesa_And_Bank_Receipt.pdf | p.1]`) to improve citation mapping

**What it returns (output)**
- `advisory_only`
- `category`
- `triage_level`
- `recommended_action`
- `confidence`
- `explanation`
- `reasons`
- `missing_information_flags`
- `evidence_citations` (source, score, excerpt)
- `legal_citations` (source, score, excerpt)

**How it makes work easier**
- **Faster intake triage:** summarizes complaint content into a suggested category and urgency.
- **Better routing/prioritization:** recommends a workflow action (e.g. queue for investigation).
- **Less manual reading:** highlights key reasons and evidence excerpts.
- **Improves completeness:** flags missing information (e.g. missing consent/ID/proof of payment).
- **Supports transparency:** provides evidence/legal citations that officers can review.

**Human decision gate**
- The result is explicitly advisory.
- An ACC officer must review and decide the final classification/action.

---

### B. Evidence DNA (AI-assisted extraction, foundation in backend)
**Purpose:** extract structured facts from evidence for casework.

**How it is used**
- Staff triggers extraction on a case evidence item.
- Backend runs extraction through an adapter layer (mock now, real model pluggable).
- Suggestions are stored as structured records (not overwriting original evidence).
- Staff reviews suggestions (accept / correct / reject).

**Typical extracted fields**
- People/names
- Dates
- Locations
- Allegations/issues
- Key values/obligations (depending on evidence)

**How it makes work easier**
- **Reduces manual document review time.**
- **Standardizes case data capture** (structured fields instead of free-form notes only).
- **Improves traceability** with citations/snippets and model metadata.
- **Keeps humans in control** through review actions.

**Safety/foundation features already built**
- Adapter interface (`mock` / `remote` selection)
- Stable schema contracts (`model_name`, `model_version`, confidence, citations, warnings/error)
- Suggestion persistence and migration
- Audit events for request/failure/review
- Async job enqueue support
- Feature flag/config (`AI_MODE`, `AI_EXTRACTION_ENABLED`)

---

### C. Justice Pulse (deterministic risk scoring, built-in)
**Purpose:** detect case-handling risk early.

**How it is used**
- Backend computes a risk result for a case using configured rules/weights.
- Frontend case workspace displays the pulse/risk information.

**Signals (examples)**
- Inactivity / delays
- Unassigned case
- Overdue tasks
- Missing consent

**How it makes work easier**
- **Prioritizes attention** on cases likely to stall.
- **Prevents backlog** by surfacing operational risks early.
- **Supports supervisors** with quick, explainable indicators.

**Why this matters**
- It is deterministic and explainable (easy to audit and tune).
- It can later be complemented by ML prediction, but does not depend on ML to be useful.

## 3. End-to-end model workflow (example)

```text
Complaint/Evidence text
        |
        v
  Frontend (staff UI)
        |
        v
  Backend API (auth + validation)
        |
        v
  Model Adapter / External Model
        |
        v
  Structured suggestion/result
        |
        +--> stored in DB (where applicable)
        +--> audit logged
        |
        v
  Staff reviews (accept/correct/reject/decide)
        |
        v
  Final case action recorded by staff
```

## 4. Practical benefits for HAKI 360 users

### For intake officers
- Faster triage and routing
- Fewer missing details at submission
- Clearer next-step recommendations

### For investigators
- Quicker evidence review
- Structured extracted facts with citations
- Less copy-paste/manual summarization

### For supervisors/admins
- Better visibility into risk and workload
- More consistent process quality
- Audit-friendly AI usage

### For complainants (indirectly)
- Faster handling of cases
- Better communication/tracking through improved operations
- Safer process because AI does not replace human review

## 5. What is still important before full production model rollout

- Use real evaluation datasets (anonymized) and measure quality.
- Monitor latency, failures, acceptance/correction rates.
- Keep model keys/config backend-only.
- Keep human review mandatory for AI suggestions.
- Version model outputs (`model_name`, `model_version`) for traceability.

In short: HAKI 360 uses models to **speed up triage, extraction, and prioritization**, while keeping **humans responsible for final decisions**.