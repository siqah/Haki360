"use client";

import { Alert, Button, Chip, Divider, MenuItem, Stack, TextField, Typography } from "@mui/material";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

import type { CaseStatus, CaseView, Decision } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { formatDateTime } from "@/lib/format/date";

import {
  ActionForm, assigneeName, field, OVERSIGHT_ROLES, Panel, readable, Resource, Status,
  TRANSITIONS, UserSelect, useResource, useStaffApi,
} from "./workspace";

const SECTIONS = [
  ["", "Overview"], ["parties", "Parties"], ["evidence", "Evidence"], ["tasks", "Tasks"],
  ["decisions", "Decisions"], ["risk", "Justice Pulse"], ["ai", "Evidence DNA"],
  ["notifications", "Notifications"], ["prosecution", "Prosecution"],
];

const CaseContext = createContext<{ record: CaseView; reloadCase: () => void } | null>(null);

export function useCase() {
  const context = useContext(CaseContext);
  if (!context) throw new Error("Case details are unavailable.");
  return context;
}

export function CaseWorkspace({ id, children }: { id: string; children: ReactNode }) {
  const api = useStaffApi();
  const pathname = usePathname();
  const recordState = useResource(useCallback(() => api.getCase(id), [api, id]));
  const base = `/cases/${encodeURIComponent(id)}`;

  return <Resource state={recordState}>{(record) => (
    <CaseContext.Provider value={{ record, reloadCase: recordState.reload }}>
      <Stack spacing={2.5}>
        <Stack spacing={1}>
          <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
            <Chip label={record.reference} size="small" color="primary" />
            <Status value={record.status} />
          </Stack>
          <Typography component="h2" variant="h4" sx={{ overflowWrap: "anywhere" }}>{record.title}</Typography>
          <Typography color="text.secondary">{record.county} · {readable(record.category)}</Typography>
        </Stack>
        <Stack component="nav" aria-label="Case sections" direction="row" useFlexGap spacing={0.5}
          sx={{ flexWrap: "wrap", borderBottom: 1, borderColor: "divider", pb: 1 }}>
          {SECTIONS.map(([section, label]) => {
            const href = section ? `${base}/${section}` : base;
            const active = pathname === href;
            return <Button key={href} component={Link} href={href} size="small"
              aria-current={active ? "page" : undefined} variant={active ? "contained" : "text"}>{label}</Button>;
          })}
        </Stack>
        {children}
      </Stack>
    </CaseContext.Provider>
  )}</Resource>;
}

export function CaseOverview() {
  const { record, reloadCase } = useCase();
  const api = useStaffApi();
  const directory = useResource(api.directory);
  const { user } = useAuth();
  const canApprove = user && OVERSIGHT_ROLES.includes(user.role);
  const statuses = (TRANSITIONS[record.status] ?? []).filter((status) =>
    status !== "closed" && (status !== "assigned" || record.assignee_id) &&
    (status !== "rejected" || canApprove),
  );
  const canAssign = ["submitted", "screening", "assigned", "investigating"].includes(record.status);

  return (
    <Stack spacing={2}>
      <Panel title="Case details" action={<Button component={Link} href={`/audit?case=${record.id}`}>Case audit events</Button>}>
        <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{record.summary || "No internal summary."}</Typography>
        <Divider />
        <Typography>Opened {formatDateTime(record.opened_at)} · Last activity {formatDateTime(record.last_activity_at)}</Typography>
        <Typography>Intake channel {readable(record.source)}</Typography>
        <Typography>Assigned officer {assigneeName(directory.data ?? [], record.assignee_id)}</Typography>
        {record.possible_duplicate_of_id && <Alert severity="warning">
          A possible duplicate was flagged. <Link href={`/cases/${record.possible_duplicate_of_id}`}>Review related case</Link>
        </Alert>}
        {record.internal_notes && <>
          <Typography component="h3" variant="subtitle1">Internal notes</Typography>
          <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{record.internal_notes}</Typography>
        </>}
      </Panel>
      {canAssign && <Panel title="Assign officer">
        <Resource state={directory}>{(users) => {
          const officers = users.filter((person) => person.is_active && person.role === "investigator");
          return officers.length ? (
            <ActionForm label="Assign case" run={async (data) => {
              const id = field(data, "assignee_id");
              if (!id || id === record.assignee_id) return;
              await api.assign(record.id, id);
              reloadCase();
              return "Case assigned.";
            }}>
              <UserSelect key={record.assignee_id} users={officers} label="Investigator"
                value={record.assignee_id ?? ""} empty="Choose an investigator" required />
            </ActionForm>
          ) : <Typography>No active investigators are available.</Typography>;
        }}</Resource>
      </Panel>}
      {statuses.length > 0 && <Panel title="Change status">
        <ActionForm key={record.status} label="Update status" run={async (data) => {
          const status = field(data, "status") as CaseStatus;
          if (!statuses.includes(status)) throw new Error("Choose an available next status.");
          if (status === "rejected" && !window.confirm(`Reject ${record.reference}?`)) return false;
          await api.transition(record.id, status, field(data, "note"));
          reloadCase();
        }}>
          <TextField select name="status" label="Next status" defaultValue={statuses[0]} required>
            {statuses.map((status) => <MenuItem key={status} value={status}>{readable(status)}</MenuItem>)}
          </TextField>
          <TextField name="note" label="Internal note" multiline minRows={2} />
        </ActionForm>
      </Panel>}
      {record.status === "pending_decision" && canApprove &&
        <Button component={Link} href={`/cases/${record.id}/decisions`} sx={{ alignSelf: "flex-start" }}>Review closure decision</Button>}
    </Stack>
  );
}

export function CaseDecisions() {
  const { record, reloadCase } = useCase();
  const { user } = useAuth();
  const api = useStaffApi();
  const [receipt, setReceipt] = useState<Decision>();
  const canApprove = user && OVERSIGHT_ROLES.includes(user.role);
  const statuses = TRANSITIONS[record.status] ?? [];

  return (
    <Stack spacing={2}>
      {receipt && <Alert severity="success">
        {readable(receipt.status)} decision recorded. {receipt.decision_type} · {formatDateTime(receipt.created_at)}
      </Alert>}
      {["closed", "rejected"].includes(record.status) ? (
        <Alert severity="info">This case has reached a final status.</Alert>
      ) : (
        <Panel title="Record a decision">
          <ActionForm label="Record decision" reset run={async (data) => {
            const resultingStatus = (field(data, "resulting_status") || null) as CaseStatus | null;
            const approve = canApprove === true && field(data, "approval") === "approve";
            const decisionType = field(data, "decision_type");
            const rationale = field(data, "rationale");
            if (!decisionType || !rationale) throw new Error("Enter a decision type and rationale.");
            if (approve && !window.confirm(`Approve this decision for ${record.reference}${resultingStatus ? ` and move it to ${readable(resultingStatus).toLowerCase()}` : ""}?`)) return false;
            const result = await api.recordDecision(record.id, {
              decision_type: decisionType, rationale, resulting_status: resultingStatus, approve,
            });
            setReceipt(result);
            reloadCase();
          }}>
            <TextField name="decision_type" label="Decision type" required
              slotProps={{ htmlInput: { maxLength: 80 } }} />
            <TextField name="rationale" label="Rationale" multiline minRows={3} required />
            <TextField key={record.status} select name="resulting_status" label="Proposed resulting status" defaultValue="">
              <MenuItem value="">Keep current status</MenuItem>
              {statuses.map((status) => <MenuItem key={status} value={status}>{readable(status)}</MenuItem>)}
            </TextField>
            {canApprove && <TextField select name="approval" label="Approval" defaultValue="propose">
              <MenuItem value="propose">Record as proposed</MenuItem>
              <MenuItem value="approve">Approve now</MenuItem>
            </TextField>}
          </ActionForm>
        </Panel>
      )}
      <Button component={Link} href={`/audit?case=${record.id}`} sx={{ alignSelf: "flex-start" }}>View case audit events</Button>
    </Stack>
  );
}
