"use client";

import {
  Alert, Box, Button, Chip, CircularProgress, Container, LinearProgress, MenuItem,
  Paper, Stack, TablePagination, TextField, Typography,
} from "@mui/material";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Fragment, Suspense, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode,
} from "react";

import { RequireAuth } from "@/components/auth/RequireAuth";
import { staffEndpoints } from "@/lib/api/staff";
import type { CaseStatus, Page, Role, UserRead } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { parseApiDate } from "@/lib/format/date";

export const STAFF_ROLES: readonly Role[] = ["admin", "supervisor", "intake_officer", "investigator"];
export const OVERSIGHT_ROLES: readonly Role[] = ["admin", "supervisor"];
export const PROSECUTION_ROLES: readonly Role[] = ["admin", "supervisor", "investigator"];
export const ROLES: readonly Role[] = [...STAFF_ROLES, "complainant"];

const NAVIGATION = [
  { label: "Cases", href: "/cases", roles: STAFF_ROLES },
  { label: "Intake", href: "/intake/new", roles: STAFF_ROLES },
  { label: "ACC Triage", href: "/triage", roles: STAFF_ROLES },
  { label: "Simulator", href: "/simulator", roles: OVERSIGHT_ROLES },
  { label: "Reports", href: "/reports", roles: OVERSIGHT_ROLES },
  { label: "Integrity Ledger", href: "/audit", roles: STAFF_ROLES },
  { label: "Users", href: "/admin/users", roles: OVERSIGHT_ROLES },
  { label: "Module status", href: "/modules", roles: STAFF_ROLES },
];

export function StaffPage({
  title, children, roles = STAFF_ROLES,
}: { title: string; children: ReactNode; roles?: readonly Role[] }) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Suspense fallback={<LinearProgress aria-label="Loading staff workspace" />}>
        <RequireAuth roles={roles}>
          <Stack spacing={3}>
            <StaffNavigation />
            <Typography component="h1" variant="h3">{title}</Typography>
            {children}
          </Stack>
        </RequireAuth>
      </Suspense>
    </Container>
  );
}

function StaffNavigation() {
  const { user } = useAuth();
  const pathname = usePathname();
  return (
    <Stack component="nav" aria-label="Staff workspace" direction="row" useFlexGap
      spacing={0.5} sx={{ flexWrap: "wrap", borderBottom: 1, borderColor: "divider", pb: 1 }}>
      {user && NAVIGATION.filter((item) => item.roles.includes(user.role)).map(({ label, href }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Button key={href} component={Link} href={href} aria-current={active ? "page" : undefined}
            variant={active ? "contained" : "text"} size="small">
            {label}
          </Button>
        );
      })}
    </Stack>
  );
}

export function useStaffApi() {
  const { request } = useAuth();
  return useMemo(() => staffEndpoints(request), [request]);
}

interface ResourceState<T> {
  data?: T;
  error?: string;
  pending: boolean;
}

export function useResource<T>(load: () => Promise<T>) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ load: () => Promise<T>; revision: number; result: ResourceState<T> }>();

  useEffect(() => {
    let active = true;
    function resolve(result: ResourceState<T>) {
      if (active) setState({ load, revision, result });
    }
    load().then(
      (data) => resolve({ data, pending: false }),
      (error: unknown) => resolve({ error: errorMessage(error), pending: false }),
    );
    return () => { active = false; };
  }, [load, revision]);

  const result: ResourceState<T> = state?.load === load
    ? { ...state.result, pending: state.revision !== revision }
    : { pending: true };
  return { ...result, reload: () => setRevision((value) => value + 1) };
}

export function Resource<T>({
  state, children,
}: { state: ResourceState<T> & { reload: () => void }; children: (data: T) => ReactNode }) {
  if (state.error && !state.pending) {
    return <Alert severity="error" action={<Button onClick={state.reload}>Retry</Button>}>{state.error}</Alert>;
  }
  if (state.data === undefined) return <LinearProgress aria-label="Loading records" />;
  return <>{state.pending && <LinearProgress aria-label="Refreshing records" />}{children(state.data)}</>;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "The request could not be completed.";
}

export function Panel({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <Paper component="section" variant="outlined" sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
      <Stack spacing={2}>
        <Stack direction="row" useFlexGap spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
          <Typography component="h2" variant="h5">{title}</Typography>
          {action}
        </Stack>
        {children}
      </Stack>
    </Paper>
  );
}

export function ActionForm({
  label, run, children, reset = false,
}: {
  label: string;
  run: (data: FormData) => Promise<string | void | false>;
  children?: ReactNode;
  reset?: boolean;
}) {
  const running = useRef(false);
  const [pending, setPending] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [feedback, setFeedback] = useState<{ severity: "success" | "error"; message: string }>();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (running.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    running.current = true;
    setPending(true);
    setFeedback(undefined);
    try {
      const message = await run(data);
      if (message === false) return;
      if (message) setFeedback({ severity: "success", message });
      if (reset) setFormVersion((value) => value + 1);
    } catch (error) {
      setFeedback({ severity: "error", message: errorMessage(error) });
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Stack component="fieldset" spacing={2} disabled={pending}
        sx={{ p: 0, m: 0, border: 0, minWidth: 0 }}>
        <Fragment key={formVersion}>{children}</Fragment>
        {feedback && <Alert severity={feedback.severity}>{feedback.message}</Alert>}
        <Button variant="contained" type="submit" disabled={pending}
          startIcon={pending ? <CircularProgress size={16} color="inherit" /> : undefined}
          sx={{ alignSelf: "flex-start" }}>
          {label}
        </Button>
      </Stack>
    </Box>
  );
}

export const CASE_STATUSES: readonly CaseStatus[] = [
  "draft", "submitted", "screening", "assigned", "investigating", "pending_decision", "closed", "rejected",
];

export const TRANSITIONS: Record<CaseStatus, readonly CaseStatus[]> = {
  draft: ["submitted"],
  submitted: ["screening", "rejected"],
  screening: ["assigned", "rejected"],
  assigned: ["investigating", "screening"],
  investigating: ["pending_decision", "assigned"],
  pending_decision: ["closed", "investigating"],
  closed: [],
  rejected: [],
};

export function readable(value: string) {
  const words = value.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function Status({ value }: { value: string }) {
  const color = ["closed", "done", "sent", "accepted", "approved", "concluded", "corrected"].includes(value)
    ? "success" : ["blocked", "failed", "rejected"].includes(value) ? "error" : "default";
  return <Chip label={readable(value)} color={color} size="small" variant="outlined" />;
}

export function field(data: FormData, name: string) {
  return String(data.get(name) ?? "").trim();
}

export function eatDate(value: string) {
  return value ? new Date(`${value}+03:00`).toISOString() : null;
}

export function dateInput(value?: string | null) {
  if (!value) return "";
  const eat = new Date(parseApiDate(value).getTime() + 3 * 60 * 60 * 1000);
  return eat.toISOString().slice(0, 16);
}

export function UserSelect({
  users, label, name = "assignee_id", value = "", required = false, empty = "Unassigned",
  disabled = false,
}: {
  users: UserRead[]; label: string; name?: string; value?: string; required?: boolean;
  empty?: string; disabled?: boolean;
}) {
  return (
    <TextField select label={label} name={name} defaultValue={value} required={required} disabled={disabled} size="small" fullWidth>
      <MenuItem value="">{empty}</MenuItem>
      {value && !users.some((user) => user.id === value) &&
        <MenuItem value={value}>{value}</MenuItem>}
      {users.map((user) => <MenuItem key={user.id} value={user.id}>{user.full_name}</MenuItem>)}
    </TextField>
  );
}

export function assigneeName(users: UserRead[], id?: string | null) {
  return id ? users.find((user) => user.id === id)?.full_name ?? id : "Unassigned";
}

export function PageControls<T>({ page, setPage }: { page: Page<T>; setPage: (page: number) => void }) {
  return (
    <TablePagination component="div" count={page.total} page={page.page - 1}
      rowsPerPage={page.page_size} rowsPerPageOptions={[]}
      onPageChange={(_, index) => setPage(index + 1)} />
  );
}
