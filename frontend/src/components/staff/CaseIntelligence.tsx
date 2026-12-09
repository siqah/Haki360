"use client";

import {
  Alert, Box, Button, LinearProgress, MenuItem, Paper, Stack, TextField, Typography,
} from "@mui/material";
import Link from "next/link";
import { useCallback } from "react";

import type { Evidence, Suggestion } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format/date";

import { useCase } from "./CaseWorkspace";
import { ActionForm, field, Panel, readable, Resource, Status, useResource, useStaffApi } from "./workspace";

export function JusticePulse() {
  const { record } = useCase();
  const api = useStaffApi();
  const score = useResource(useCallback(() => api.risk(record.id), [api, record.id]));

  return <Panel title="Justice Pulse" action={<Button onClick={score.reload} disabled={score.pending}>Refresh score</Button>}>
    <Resource state={score}>{(result) => (
      <Stack spacing={2}>
        <Typography variant="h4">{result.score} / 100</Typography>
        <Typography color="text.secondary">Operational priority score calculated from case activity, assignments, tasks and consent.</Typography>
        <LinearProgress variant="determinate" value={result.score} aria-label="Operational priority score"
          sx={{ height: 8, borderRadius: 2 }} />
        <Typography variant="body2">Last case activity {formatDateTime(record.last_activity_at)}</Typography>
        <Typography component="h3" variant="h6">Contributing factors</Typography>
        {result.reasons.length === 0 && <Typography>No active risk signals.</Typography>}
        {result.reasons.map((reason) => (
          <Paper key={reason.rule} variant="outlined" sx={{ px: 2, py: 1.5 }}>
            <Typography variant="subtitle1">{readable(reason.rule)} · +{reason.weight}</Typography>
            <Typography>{reason.detail}</Typography>
            {reason.fields.includes("tasks.due_at") && <Button component={Link} href={`/cases/${record.id}/tasks`}>Review tasks</Button>}
            {reason.fields.includes("parties.consent_given") && <Button component={Link} href={`/cases/${record.id}/parties`}>Review consent</Button>}
          </Paper>
        ))}
        {result.next_steps.length > 0 && <>
          <Typography component="h3" variant="h6">Suggested next steps</Typography>
          <Box component="ul" sx={{ my: 0, pl: 3 }}>
            {result.next_steps.map((step) => <li key={step}>{step}</li>)}
          </Box>
        </>}
      </Stack>
    )}</Resource>
  </Panel>;
}

export function EvidenceDna() {
  const { record } = useCase();
  const api = useStaffApi();
  const evidence = useResource(useCallback(() => api.evidence(record.id), [api, record.id]));
  const suggestions = useResource(useCallback(() => api.suggestions(record.id), [api, record.id]));

  return (
    <Stack spacing={2}>
      <Panel title="Analyze evidence" action={<Button component={Link} href={`/cases/${record.id}/evidence`}>Evidence files</Button>}>
        <Resource state={evidence}>{(files) => (
          <Resource state={suggestions}>{(items) => {
            const analyzed = new Set(items.map((item) => item.evidence_id));
            const available = files.filter((file) => !analyzed.has(file.id));
            if (!files.length) return <Typography>Upload a file to generate cited suggestions.</Typography>;
            if (!available.length) return <Typography>All uploaded files have suggestions.</Typography>;
            return (
              <ActionForm label="Generate suggestions" reset run={async (data) => {
                const evidenceId = field(data, "evidence_id");
                if (!available.some((file) => file.id === evidenceId)) throw new Error("Choose an evidence file.");
                const matches = await api.extract(record.id, evidenceId);
                suggestions.reload();
                return matches.length === 0
                  ? "No fields could be extracted. Use a plain-text file for the demo extractor."
                  : `${matches.length} ${matches.length === 1 ? "suggestion" : "suggestions"} ready for review.`;
              }}>
                <Typography color="text.secondary">The demo extractor reads text. Review each suggestion against its cited passage.</Typography>
                <TextField select name="evidence_id" label="Evidence file" defaultValue="" required>
                  <MenuItem value="">Choose a file</MenuItem>
                  {available.map((file) => <MenuItem key={file.id} value={file.id}>{file.filename}</MenuItem>)}
                </TextField>
              </ActionForm>
            );
          }}</Resource>
        )}</Resource>
      </Panel>
      <Panel title="Cited suggestions" action={<Button onClick={suggestions.reload} disabled={suggestions.pending}>Refresh</Button>}>
        <Resource state={suggestions}>{(items) => items.length ? items.map((suggestion) => (
          <SuggestionCard key={suggestion.id} suggestion={suggestion}
            file={evidence.data?.find((file) => file.id === suggestion.evidence_id)} onReviewed={suggestions.reload} />
        )) : <Typography>No suggestions have been generated.</Typography>}</Resource>
      </Panel>
    </Stack>
  );
}

function SuggestionCard({
  suggestion, file, onReviewed,
}: { suggestion: Suggestion; file?: Evidence; onReviewed: () => void }) {
  const api = useStaffApi();
  const { field: extracted, status } = suggestion;
  const { citation } = extracted;
  return (
    <Paper variant="outlined" sx={{ p: 2, overflowWrap: "anywhere" }}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between" }}>
          <Typography component="h3" variant="h6">{readable(extracted.field_name)}</Typography>
          <Status value={status} />
        </Stack>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
          <Box>
            <Typography variant="overline">{status === "corrected" ? "Corrected value" : "Extracted value"}</Typography>
            <Typography sx={{ whiteSpace: "pre-wrap" }}>{extracted.value}</Typography>
            <Typography variant="body2" color="text.secondary">{Math.round(extracted.confidence * 100)}% extraction confidence · {suggestion.model_version}</Typography>
          </Box>
          <Box sx={{ bgcolor: "action.hover", p: 1.5, borderRadius: 1 }}>
            <Typography variant="subtitle2">{file?.filename ?? "Source passage"}</Typography>
            <Typography component="blockquote" sx={{ m: "0.5rem 0", whiteSpace: "pre-wrap" }}>
              <Box component="mark" sx={{ color: "inherit", bgcolor: "secondary.light" }}>{citation.quote}</Box>
            </Typography>
            <Typography variant="caption">Characters {citation.start_offset}–{citation.end_offset}</Typography>
          </Box>
        </Box>
        {status === "pending" && <ActionForm label="Save review" run={async (data) => {
          const value = field(data, "value");
          const reason = field(data, "reason");
          if (reason && !value) {
            // explicit reject
            await api.review(suggestion.id, { action: "reject", reason });
            onReviewed();
            return;
          }
          if (!value) throw new Error("Enter a value to confirm or correct the suggestion.");
          await api.review(suggestion.id, value === extracted.value
            ? { action: "accept" }
            : { action: "correct", value });
          onReviewed();
        }}>
          <TextField name="value" label="Confirm or correct the suggested value" defaultValue={extracted.value} fullWidth />
          <TextField name="reason" label="Reject reason (optional - fill to reject)" fullWidth />
        </ActionForm>}
        {status === "corrected" && <Alert severity="info">The citation above preserves the original source passage.</Alert>}
      </Stack>
    </Paper>
  );
}
