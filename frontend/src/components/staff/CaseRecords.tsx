"use client";

import {
  Alert, Box, Button, Checkbox, FormControlLabel, MenuItem, Paper, Stack, TextField, Typography,
} from "@mui/material";
import Link from "next/link";
import { useCallback, useState } from "react";

import type { PartyCreate, Task, TaskStatus, UserRead } from "@/lib/api/types";
import { formatDateTime, parseApiDate } from "@/lib/format/date";

import { useCase } from "./CaseWorkspace";
import {
  ActionForm, assigneeName, dateInput, eatDate, field, Panel, readable, Resource, Status,
  UserSelect, useResource, useStaffApi,
} from "./workspace";

export function CaseParties() {
  const { record } = useCase();
  const api = useStaffApi();
  const parties = useResource(useCallback(() => api.parties(record.id), [api, record.id]));
  const directory = useResource(api.directory);

  return (
    <Stack spacing={2}>
      <Panel title="Case parties">
        <Resource state={parties}>{(rows) => rows.length ? rows.map((party) => (
          <Paper key={party.id} variant="outlined" sx={{ p: 2, overflowWrap: "anywhere" }}>
            <Typography variant="subtitle1">{party.full_name}</Typography>
            <Typography variant="body2">{readable(party.role)}{party.is_anonymous ? " · Anonymous in public records" : ""}</Typography>
            {party.contact && <Typography variant="body2">{party.contact}</Typography>}
            <Typography variant="body2" color="text.secondary">{party.consent_given ? "Consent recorded" : "Consent outstanding"}</Typography>
          </Paper>
        )) : <Typography>No parties are linked to this case.</Typography>}</Resource>
      </Panel>
      <Panel title="Add party">
        <ActionForm label="Add party" reset run={async (data) => {
          const fullName = field(data, "full_name");
          if (!fullName) throw new Error("Enter the party’s full name.");
          await api.addParty(record.id, {
            role: field(data, "role") as PartyCreate["role"],
            full_name: fullName,
            contact: field(data, "contact"),
            consent_given: data.has("consent_given"),
            is_anonymous: data.has("is_anonymous"),
            user_id: field(data, "user_id") || null,
          });
          parties.reload();
          return "Party added.";
        }}>
          <TextField select name="role" label="Party role" defaultValue="respondent">
            <MenuItem value="respondent">Respondent</MenuItem>
            <MenuItem value="complainant">Complainant</MenuItem>
          </TextField>
          <TextField name="full_name" label="Full name" required slotProps={{ htmlInput: { maxLength: 200 } }} />
          <TextField name="contact" label="Contact details" />
          <UserSelect users={(directory.data ?? []).filter((user) => user.role === "complainant")}
            name="user_id" label="Linked complainant account" empty="No linked account" />
          <FormControlLabel control={<Checkbox name="consent_given" />} label="Consent recorded" />
          <FormControlLabel control={<Checkbox name="is_anonymous" />} label="Keep the party anonymous outside staff views" />
        </ActionForm>
      </Panel>
    </Stack>
  );
}

export function CaseEvidence() {
  const { record } = useCase();
  const api = useStaffApi();
  const evidence = useResource(useCallback(() => api.evidence(record.id), [api, record.id]));

  return (
    <Stack spacing={2}>
      <Panel title="Evidence files" action={<Button component={Link} href={`/cases/${record.id}/ai`}>Open Evidence DNA</Button>}>
        <Resource state={evidence}>{(files) => files.length ? files.map((file) => (
          <Paper key={file.id} variant="outlined" sx={{ p: 2, overflowWrap: "anywhere" }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "space-between" }}>
              <Typography variant="subtitle1">{file.filename}</Typography>
              <Status value={file.validation_status} />
            </Stack>
            <Typography variant="body2">{file.content_type} · {file.size_bytes.toLocaleString()} bytes · {readable(file.access_class)}</Typography>
            <Typography variant="body2">Uploaded {formatDateTime(file.created_at)}</Typography>
            <Typography variant="caption" color="text.secondary">SHA-256 {file.checksum_sha256}</Typography>
          </Paper>
        )) : <Typography>No evidence has been uploaded.</Typography>}</Resource>
      </Panel>
      <Panel title="Upload evidence">
        <ActionForm label="Upload file" reset run={async (data) => {
          const file = data.get("upload");
          if (!(file instanceof File) || !file.size) throw new Error("Choose a file that contains data.");
          await api.uploadEvidence(record.id, data);
          evidence.reload();
          return "Evidence uploaded.";
        }}>
          <Typography component="label">
            Evidence file
            <Box component="input" type="file" name="upload" required
              accept=".pdf,.png,.jpg,.jpeg,.txt,.docx" sx={{ display: "block", mt: 1, maxWidth: "100%" }} />
          </Typography>
          <TextField select name="access_class" label="Access classification" defaultValue="internal">
            <MenuItem value="internal">Internal</MenuItem>
            <MenuItem value="restricted">Restricted</MenuItem>
            <MenuItem value="public">Public</MenuItem>
          </TextField>
        </ActionForm>
      </Panel>
    </Stack>
  );
}

export function CaseTasks() {
  const { record, reloadCase } = useCase();
  const api = useStaffApi();
  const tasks = useResource(useCallback(() => api.tasks(record.id), [api, record.id]));
  const directory = useResource(api.directory);
  const users = directory.data ?? [];

  function refresh() {
    tasks.reload();
    reloadCase();
  }

  return (
    <Stack spacing={2}>
      <Panel title="Investigation tasks">
        <Resource state={tasks}>{(rows) => rows.length ? rows.map((task) =>
          <TaskRow key={task.id} task={task} users={users} onSaved={refresh} />,
        ) : <Typography>No tasks have been added.</Typography>}</Resource>
      </Panel>
      <Panel title="Create task">
        <ActionForm label="Create task" reset run={async (data) => {
          const title = field(data, "title");
          if (!title) throw new Error("Enter a task title.");
          await api.createTask(record.id, {
            title, assignee_id: field(data, "assignee_id") || null, due_at: eatDate(field(data, "due_at")),
          });
          refresh();
          return "Task created.";
        }}>
          <TextField name="title" label="Task title" required slotProps={{ htmlInput: { maxLength: 300 } }} />
          <UserSelect users={users.filter((user) => user.is_active && user.role !== "complainant")} label="Assign to" />
          {directory.error && <Alert severity="warning" action={<Button onClick={directory.reload}>Retry</Button>}>{directory.error}</Alert>}
          <DateField label="Due date (EAT)" name="due_at" />
        </ActionForm>
      </Panel>
    </Stack>
  );
}

export function DateField({
  label, name, value,
}: { label: string; name: string; value?: string | null }) {
  return <TextField label={label} name={name} type="datetime-local" defaultValue={dateInput(value)}
    slotProps={{ inputLabel: { shrink: true } }} />;
}

function TaskRow({ task, users, onSaved }: { task: Task; users: UserRead[]; onSaved: () => void }) {
  const api = useStaffApi();
  const [now] = useState(() => Date.now());
  const overdue = task.status !== "done" && task.due_at && parseApiDate(task.due_at).getTime() < now;
  return (
    <Paper component="details" variant="outlined" sx={{ p: 2 }}>
      <Box component="summary" sx={{ cursor: "pointer" }}>
        <Typography component="span" variant="subtitle1" sx={{ mr: 1 }}>{task.title}</Typography>
        <Status value={task.status} />
        {overdue && <Typography component="span" color="error.main" sx={{ ml: 1 }}>Overdue</Typography>}
      </Box>
      <Stack spacing={2} sx={{ mt: 2 }}>
        <Typography variant="body2">Assigned to {assigneeName(users, task.assignee_id)}
          {task.due_at ? ` · Due ${formatDateTime(task.due_at)}` : ""}</Typography>
        <ActionForm label="Save task" run={async (data) => {
          const due = field(data, "due_at");
          if (task.due_at && !due) throw new Error("Enter a replacement due date.");
          await api.updateTask(task.id, {
            status: field(data, "status") as TaskStatus,
            blocker_note: field(data, "blocker_note"),
            due_at: due && due !== dateInput(task.due_at) ? eatDate(due) ?? undefined : undefined,
          });
          onSaved();
          return "Task updated.";
        }}>
          <TextField select name="status" label="Task status" defaultValue={task.status}>
            {["open", "blocked", "done"].map((status) => <MenuItem key={status} value={status}>{readable(status)}</MenuItem>)}
          </TextField>
          <TextField name="blocker_note" label="Blocker note" defaultValue={task.blocker_note} multiline />
          <DateField label="Due date (EAT)" name="due_at" value={task.due_at} />
        </ActionForm>
      </Stack>
    </Paper>
  );
}
