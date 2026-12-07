# HAKI 360: plan to win

> Companion to [`STATUS.md`](../STATUS.md). STATUS.md tracks *what is done*; this file covers *what to build next and why it wins*.
> Last updated: 2026-12-07

## 1. What judges score, and where we stand

Most hackathons judge on some mix of the criteria below. Check the official rubric and re-weight this table once you have it.

| Criterion | What judges look for | Where we are | Gap to close |
|---|---|---|---|
| **Problem and impact** | A real, specific problem; clear users; measurable benefit | Access to justice in Kenya: complaints get lost, complainants are not kept informed, cases stall | A sharp one-sentence problem statement with **sourced** figures, and a named user persona |
| **Innovation** | Something others will not have | Justice Pulse, Evidence DNA with citations, a hash-chained Integrity Ledger, a privacy-safe public tracker | Make them **visible in the UI** (staff and AI pages are not built yet) and use a **real LLM** |
| **Technical execution** | It works, end to end, live | Complete backend (36 tests), public frontend (48 tests), CI-ready | The staff workspace and AI pages; a deployed URL |
| **Design and UX** | Polished, accessible, mobile-friendly | Branded light theme, responsive public pages, accessibility basics | Staff UI polish, Swahili toggle, loading and empty states everywhere |
| **Feasibility and scale** | Could this really be adopted? | Mock adapters for eCitizen, Judiciary e-filing, OAG ICMS; RBAC; audit trail | A one-slide adoption path, and data-protection compliance (Kenya Data Protection Act, 2019) |
| **Presentation** | Clear story, confident demo, on time | Demo path drafted in STATUS.md | Pitch deck, rehearsed 3-minute demo, backup video |

## 2. Next steps, in priority order

### P0: must have to compete (the demo does not work without these)

| # | Task | Owner | Why it matters |
|---|---|---|---|
| 1 | Merge PR #2 (run frontend and backend together) and confirm `make up` works on a Docker machine | Backend | Everyone can run the full stack |
| 2 | **Staff layout + case list** (`/cases`): status chips, filters, assignee, last activity | Frontend | Judges need to see the staff side |
| 3 | **Case workspace** (`/cases/[id]`): overview, assign, status transitions (allowed next states only), parties, evidence upload, tasks | Frontend | This is the core product |
| 4 | **Justice Pulse panel**: score gauge, reasons, next steps | Frontend | First AI differentiator, and the backend is ready |
| 5 | **Evidence DNA review**: suggestions with highlighted citations, Accept/Correct | Frontend | Shows "AI with a human in the loop", which judges value |
| 6 | **Token refresh** on 401, and role-aware navigation | Frontend | Prevents the demo breaking after 60 minutes |
| 7 | **Deploy** (e.g. Vercel for the frontend; Render, Railway or Fly for the backend and Postgres) and seed demo data | Both | A live URL beats localhost; judges can try it themselves |

### P1: what turns a good project into a winning one

| # | Task | Owner | Why it wins |
|---|---|---|---|
| 8 | **Real LLM for Evidence DNA.** Implement `ProductionLLMClient` in `backend/app/modules/evidence_dna/llm_client.py` (protocol already defined) using Claude or another model; keep the mock as fallback behind a setting | Backend | "Real AI, with citations you can verify" is the strongest technical claim |
| 9 | **Public "Verify this record" page.** Anyone enters a reference and sees "ledger intact". `/audit/verify` is staff-only today, so add a public endpoint that returns only a valid/invalid flag and a timestamp (no event data) | Both | Makes the integrity story tangible; few teams will have tamper evidence |
| 10 | **Supervisor dashboard**: backlog by status, cases at risk (Pulse), county chart (`/reports/counties`), What-If Simulator chart | Frontend | Shows impact at system level, not just one case |
| 11 | **Swahili / English toggle** on public pages | Frontend | Inclusion; locally credible |
| 12 | **SMS updates story.** Show the mock SMS sent when a decision is recorded (worker + notifications module) | Backend | Reaches complainants without smartphones or data |

### P2: nice to have if time remains

- **USSD or SMS intake** (e.g. via Africa's Talking sandbox) so a complaint can be filed from a feature phone. This has very high impact if feasible, but treat it as a stretch.
- Accessibility audit (keyboard, contrast, screen reader) with a short note in the pitch.
- Implement the BHADR scheduling stub, or remove it from the pitch.
- Simple analytics: average time from submission to decision.

## 3. Demo script (3 minutes)

Rehearse it until it fits comfortably. Use seeded data; never type long text live.

1. **Hook (20s):** one person's story. "Wanjiku reported a land grab. Months later, nobody can tell her where her case is."
2. **Complainant (40s):** submit on a phone-sized screen, get `HAKI-2026-…`, track it and show the progress bar. Point out that internal notes never appear.
3. **Staff (60s):** supervisor signs in, sees **Justice Pulse** flag the 21-day-inactive case, assigns an investigator, uploads evidence, and **Evidence DNA** suggests the incident date with the exact quote highlighted. The investigator accepts it.
4. **Accountability (30s):** run ledger verification and show "valid". Optionally tamper with a record in the database and show it detected (rehearse this).
5. **Scale (20s):** supervisor dashboard and What-If Simulator, e.g. "if 30 more cases arrive in Kisumu, these officers overload."
6. **Close (10s):** adoption path (eCitizen, Judiciary e-filing, OAG ICMS adapters exist as mocks) and the ask.

**Backup:** record a clean screen capture of this exact flow the day before. If Wi-Fi or the deployment fails, play the video.

## 4. Pitch deck outline (6–8 slides)

1. Title and one-line value proposition
2. Problem, with **cited** statistics (do not use unsourced numbers; judges check)
3. Persona and journey: complainant, intake officer, investigator, supervisor
4. Solution: live demo (or screenshots as backup)
5. What makes it different: Pulse, Evidence DNA with citations, Integrity Ledger, privacy-safe tracker
6. Architecture (reuse the Mermaid diagram from `docs/INTEGRATION.md`) and security and privacy (RBAC, audit, consent, Data Protection Act)
7. Adoption and scale: integrations, pilot county, rough cost to run
8. Team and next steps

## 5. Working rhythm

- **Daily:** 10-minute stand-up (what I did, what I'm doing next, what blocks me). Update STATUS.md in each PR.
- **Every P0/P1 item becomes a GitHub Issue**, linked from its PR with `Closes #N`.
- **Feature freeze** the evening before judging: only bug fixes and demo polish after that.
- **Dress rehearsal** on the deployed URL, on the presenting laptop, with the projector resolution.

## 6. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Live demo breaks (network, deploy, expired token) | Backup video; token refresh (P0 #6); seed the database just before presenting |
| LLM is slow, costly or unavailable on stage | Cache the demo document's extraction; fall back to the mock client behind a setting |
| Scope creep | P0 first, P1 only after P0 is demo-ready; freeze date |
| "Is this just a CRUD app?" | Lead the demo with Pulse, Evidence DNA and the ledger, not forms |
| Data privacy questions | Point to consent capture, the public/internal data split, RBAC, the audit trail and the Data Protection Act |
