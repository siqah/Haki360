"use client";

import { Button, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { useCallback, useState } from "react";

import type {
  CaseStatus, NotificationCreate, ProsecutionCreate, ProsecutionFile, ProsecutionStatus, UserRead,
} from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { formatDateTime } from "@/lib/format/date";

import { DateField } from "./CaseRecords";
import { useCase } from "./CaseWorkspace";
import {
  ActionForm, assigneeName, dateInput, eatDate, field, Panel, PROSECUTION_ROLES, readable,
  Resource, Status, UserSelect, useResource, useStaffApi,
} from "./workspace";

const MILESTONES: Record<CaseStatus, string> = {
  draft: "Received", submitted: "Received", screening: "Received", assigned: "In progress",
  investigating: "In progress", pending_decision: "Decision", closed: "Closed", rejected: "Closed",
};

export function CaseNotifications() {
  const { record } = useCase();
  const api = useStaffApi();
  const [channel, setChannel] = useState<NotificationCreate["channel"]>("email");
  const notices = useResource(useCallback(() => api.notifications(record.id), [api, record.id]));

  return (
    <Stack spacing={2}>
      <Panel title="Delivery history" action={<Button onClick={notices.reload} disabled={notices.pending}>Refresh delivery</Button>}>
        <Resource state={notices}>{(items) => items.length ? [...items].reverse().map((notice) => (
          <Paper key={notice.id} variant="outlined" sx={{ p: 2, overflowWrap: "anywhere" }}>
            <Stack direction="row" sx={{ justifyContent: "space-between" }} useFlexGap spacing={1}>
              <Typography variant="subtitle1">{readable(notice.template)} · {notice.channel.toUpperCase()}</Typography>
              <Status value={notice.status} />
            </Stack>
            <Typography variant="body2">{notice.recipient}</Typography>
            <Typography>{notice.body}</Typography>
            {notice.provider_id && <Typography variant="caption">Provider reference {notice.provider_id}</Typography>}
          </Paper>
        )) : <Typography>No notifications have been queued.</Typography>}</Resource>
      </Panel>
      <Panel title="Queue notification">
        <Typography color="text.secondary">Demo messages are delivered through the mock SMS and email gateway.</Typography>
        <ActionForm label="Queue notification" reset run={async (data) => {
          const recipient = field(data, "recipient");
          if (!recipient || (channel === "sms" && !/^\+?[\d\s()-]{7,20}$/.test(recipient))) {
            throw new Error("Enter a valid recipient.");
          }
          await api.notify(record.id, {
            template: field(data, "template") as NotificationCreate["template"],
            channel, recipient,
            context: { milestone: MILESTONES[record.status] },
          });
          notices.reload();
          return "Notification queued.";
        }}>
          <TextField select name="template" label="Template" defaultValue="case_update">
            <MenuItem value="case_update">Case update</MenuItem>
            <MenuItem value="case_received">Case received</MenuItem>
          </TextField>
          <TextField select label="Channel" value={channel}
            onChange={(event) => setChannel(event.target.value as NotificationCreate["channel"])}>
            <MenuItem value="email">Email</MenuItem>
            <MenuItem value="sms">SMS</MenuItem>
          </TextField>
          <TextField key={channel} name="recipient" required type={channel === "email" ? "email" : "tel"}
            label={channel === "email" ? "Recipient email address" : "Recipient phone number"} />
        </ActionForm>
      </Panel>
    </Stack>
  );
}

const PROSECUTION_STATUSES: readonly ProsecutionStatus[] = ["prepared", "filed", "hearing", "concluded", "withdrawn"];

function prosecutionFields(data: FormData): ProsecutionCreate {
  const charge = field(data, "charge");
  const court = field(data, "court");
  if (!charge || !court) throw new Error("Enter a charge and court.");
  return {
    charge, court, file_number: field(data, "file_number"),
    prosecutor_id: field(data, "prosecutor_id") || null,
    filed_at: eatDate(field(data, "filed_at")),
    next_hearing_at: eatDate(field(data, "next_hearing_at")),
    notes: field(data, "notes"),
  };
}

function ProsecutionFields({ users, file }: { users: UserRead[]; file?: ProsecutionFile }) {
  return (
    <>
      <TextField name="charge" label="Charge" required defaultValue={file?.charge} slotProps={{ htmlInput: { maxLength: 300 } }} />
      <TextField name="court" label="Court or tribunal" required defaultValue={file?.court} slotProps={{ htmlInput: { maxLength: 200 } }} />
      <TextField name="file_number" label="Filing number" defaultValue={file?.file_number} slotProps={{ htmlInput: { maxLength: 80 } }} />
      <UserSelect users={users} name="prosecutor_id" label="Responsible officer" value={file?.prosecutor_id ?? ""} />
      {file && <TextField select name="status" label="Prosecution status" defaultValue={file.status}>
        {PROSECUTION_STATUSES.map((status) => <MenuItem key={status} value={status}>{readable(status)}</MenuItem>)}
      </TextField>}
      <DateField name="filed_at" label="Filed at (EAT)" value={file?.filed_at} />
      <DateField name="next_hearing_at" label="Next hearing (EAT)" value={file?.next_hearing_at} />
      <TextField name="notes" label="Case notes or tribunal outcome" multiline minRows={2} defaultValue={file?.notes} />
    </>
  );
}

export function CaseProsecution() {
  const { record } = useCase();
  const { user } = useAuth();
  const api = useStaffApi();
  const files = useResource(useCallback(() => api.prosecution(record.id), [api, record.id]));
  const directory = useResource(api.directory);
  const users = (directory.data ?? []).filter((person) => person.is_active && person.role !== "complainant");
  const canEdit = user && PROSECUTION_ROLES.includes(user.role);

  return (
    <Stack spacing={2}>
      <Panel title="Prosecution files">
        <Resource state={files}>{(items) => items.length ? items.map((file) => (
          <Paper key={file.id} variant="outlined" sx={{ p: 2, overflowWrap: "anywhere" }}>
            <Stack spacing={1}>
              <Stack direction="row" useFlexGap spacing={1} sx={{ justifyContent: "space-between" }}>
                <Typography variant="h6">{file.charge}</Typography>
                <Status value={file.status} />
              </Stack>
              <Typography>{file.court}{file.file_number ? ` · ${file.file_number}` : ""}</Typography>
              <Typography variant="body2">Responsible officer {assigneeName(directory.data ?? [], file.prosecutor_id)}</Typography>
              {file.filed_at && <Typography variant="body2">Filed {formatDateTime(file.filed_at)}</Typography>}
              {file.next_hearing_at && <Typography variant="body2">Next hearing {formatDateTime(file.next_hearing_at)}</Typography>}
              {file.notes && <Typography sx={{ whiteSpace: "pre-wrap" }}>{file.notes}</Typography>}
              {canEdit && <details>
                <summary>Edit prosecution file</summary>
                <Stack sx={{ mt: 2 }}>
                  <ActionForm key={file.updated_at} label="Save prosecution file" run={async (data) => {
                    const submitted = prosecutionFields(data);
                    const status = field(data, "status") as ProsecutionStatus;
                    const changed = Object.fromEntries(Object.entries(submitted).filter(([name, value]) => {
                      const previous = file[name as keyof ProsecutionCreate];
                      if (name === "filed_at" || name === "next_hearing_at") {
                        return field(data, name) !== dateInput(previous);
                      }
                      return value !== previous;
                    }));
                    if (status === file.status && !Object.keys(changed).length) return;
                    await api.updateProsecution(file.id, { ...changed, status: status !== file.status ? status : undefined });
                    files.reload();
                  }}>
                    <ProsecutionFields file={file} users={users} />
                  </ActionForm>
                </Stack>
              </details>}
            </Stack>
          </Paper>
        )) : <Typography>No prosecution files have been recorded.</Typography>}</Resource>
      </Panel>
      {canEdit && <Panel title="Create prosecution file">
        <ActionForm label="Create file" reset run={async (data) => {
          await api.createProsecution(record.id, prosecutionFields(data));
          files.reload();
          return "Prosecution file created.";
        }}>
          <ProsecutionFields users={users} />
        </ActionForm>
      </Panel>}
    </Stack>
  );
}
