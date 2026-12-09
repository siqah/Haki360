"use client";

import {
  Alert, Box, Chip, Divider, Paper, Stack, TextField, Typography,
} from "@mui/material";
import { useState } from "react";

import type { TriageResult } from "@/lib/api/types";

import { ActionForm, Panel, field, useStaffApi } from "./workspace";

const SAMPLE = `Complainant: Peter Kamau Kariuki, National ID No. 24891034, residing in Nyeri County.
Signed consent and declaration attached. Respondent: Advocate at Kariuki & Associates Advocates (Advocate).
Nature of matter: Sale of agricultural parcel in Kiganjo/Mathira area and client funds received by the advocate on behalf of the complainant.
Complaint summary: I instructed the advocate to handle the completion of my land sale transaction and receive the balance of the purchase price of KSh 650,000. The buyer paid KSh 650,000 to the advocate's firm in August 2026. Since then, the advocate has withheld the funds and failed to remit the money to me despite repeated calls, WhatsApp messages, and a formal demand letter.

[SOURCE: Mpesa_And_Bank_Receipt.pdf | p.1]
Transaction Date: 14/08/2026. Amount Received by Law Firm Account: KES 650,000.00.
Reference: Land Sale Balance - Parcel Nyeri/Kiganjo/1142. Status: Completed / Cleared.
No subsequent remittance or statement of account has been issued to the complainant.

[SOURCE: Demand_Letter_Copy.pdf | p.1]
Dated 22/10/2026. Formal demand requesting release of KSh 650,000 withheld sale proceeds and a full statement of account within 14 days. No response received.`;

export function TriageAdvisory() {
  const api = useStaffApi();
  const [result, setResult] = useState<TriageResult>();

  return (
    <Stack spacing={2}>
      <Alert severity="info">
        Advisory ACC triage powered by the HAKI360 model. Results are decision support only and must be reviewed by an authorized ACC officer.
      </Alert>

      <Panel title="Submission stream">
        <ActionForm label="Run triage" run={async (data) => {
          const submission = field(data, "submission_stream");
          if (!submission || submission.trim().length < 20) {
            throw new Error("Paste the complaint submission text (or use the sample) before running triage.");
          }
          setResult(await api.analyzeTriage(submission));
        }}>
          <TextField
            name="submission_stream"
            label="Complaint / evidence text stream"
            defaultValue={SAMPLE}
            multiline
            minRows={10}
            fullWidth
            helperText="Use plain text. Optional: prefix sections with [SOURCE: filename | page/section] for citation mapping."
          />
        </ActionForm>
      </Panel>

      {result && <TriageResultView result={result} />}
    </Stack>
  );
}

function TriageResultView({ result }: { result: TriageResult }) {
  return (
    <Stack spacing={2}>
      {result.advisory_only && (
        <Alert severity="warning">
          Advisory output only — final classification, closure, withdrawal, or escalation remains subject to authorized ACC officer review.
        </Alert>
      )}

      <Panel title="Triage assessment">
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
          <Chip label={`Category: ${result.category}`} color="primary" />
          <Chip label={`Triage: ${result.triage_level}`} color="secondary" />
          <Chip label={`Confidence: ${(result.confidence * 100).toFixed(0)}%`} variant="outlined" />
        </Stack>
        <Box>
          <Typography variant="overline">Recommended action</Typography>
          <Typography>{result.recommended_action}</Typography>
        </Box>
        <Box>
          <Typography variant="overline">Explanation</Typography>
          <Typography sx={{ whiteSpace: "pre-wrap" }}>{result.explanation}</Typography>
        </Box>
      </Panel>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
        <Panel title="Reasons">
          {result.reasons.length ? (
            <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2 }}>
              {result.reasons.map((reason, i) => <Typography component="li" key={i}>{reason}</Typography>)}
            </Stack>
          ) : <Typography color="text.secondary">No reasons returned.</Typography>}
        </Panel>

        <Panel title="Missing information flags">
          {result.missing_information_flags.length ? (
            <Stack spacing={1}>
              {result.missing_information_flags.map((flag, i) => (
                <Alert key={i} severity="warning" variant="outlined">{flag}</Alert>
              ))}
            </Stack>
          ) : <Alert severity="success" variant="outlined">No missing information flags.</Alert>}
        </Panel>
      </Box>

      <Panel title="Evidence citations">
        {result.evidence_citations.length ? (
          <Stack spacing={2}>
            {result.evidence_citations.map((c, i) => (
              <Paper key={i} variant="outlined" sx={{ p: 2 }}>
                <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", mb: 1 }}>
                  <Typography variant="subtitle2">{c.source}</Typography>
                  <Typography variant="caption" color="text.secondary">Score: {c.score.toFixed(4)}</Typography>
                </Stack>
                <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>{c.excerpt}</Typography>
              </Paper>
            ))}
          </Stack>
        ) : <Typography color="text.secondary">No evidence citations returned.</Typography>}
      </Panel>

      <Panel title="Legal citations">
        {result.legal_citations.length ? (
          <Stack spacing={2}>
            {result.legal_citations.map((c, i) => (
              <Paper key={i} variant="outlined" sx={{ p: 2 }}>
                <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", mb: 1 }}>
                  <Typography variant="subtitle2">{c.source}</Typography>
                  <Typography variant="caption" color="text.secondary">Score: {c.score.toFixed(4)}</Typography>
                </Stack>
                <Divider sx={{ mb: 1 }} />
                <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>{c.excerpt}</Typography>
              </Paper>
            ))}
          </Stack>
        ) : <Typography color="text.secondary">No legal citations returned.</Typography>}
      </Panel>
    </Stack>
  );
}
