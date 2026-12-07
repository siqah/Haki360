"use client";

import {
  Box, Button, Checkbox, FormControlLabel, Link, MenuItem, Paper, Stack, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import NextLink from "next/link";
import { useCallback, useState, type FormEvent } from "react";

import type { CaseFilters, CaseView, RiskResult, UserRead } from "@/lib/api/types";
import { COUNTIES } from "@/lib/constants/kenya";
import { formatDateTime } from "@/lib/format/date";

import { assigneeName, CASE_STATUSES, field, PageControls, readable, Resource, Status, useResource, useStaffApi } from "./workspace";

export function CaseQueue() {
  const api = useStaffApi();
  const directory = useResource(api.directory);
  const [filters, setFilters] = useState<CaseFilters>({});
  const [page, setPage] = useState(1);
  const [showRisk, setShowRisk] = useState(false);
  const cases = useResource(useCallback(() => api.listCases(page, filters), [api, page, filters]));
  const users = directory.data ?? [];

  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPage(1);
    setFilters({
      search: field(data, "search"), status: field(data, "status"), county: field(data, "county"),
      category: field(data, "category"), assignee_id: field(data, "assignee_id"),
    });
  }

  return (
    <Stack spacing={2}>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Box component="form" onSubmit={filter}
          sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "2fr repeat(4, 1fr) auto" } }}>
          <TextField label="Reference or title" name="search" size="small" slotProps={{ htmlInput: { maxLength: 300 } }} />
          <TextField select label="Status" name="status" defaultValue="" size="small">
            <MenuItem value="">All statuses</MenuItem>
            {CASE_STATUSES.map((status) => <MenuItem key={status} value={status}>{readable(status)}</MenuItem>)}
          </TextField>
          <TextField select label="County" name="county" defaultValue="" size="small">
            <MenuItem value="">All counties</MenuItem>
            {COUNTIES.map((county) => <MenuItem key={county} value={county}>{county}</MenuItem>)}
          </TextField>
          <TextField label="Category" name="category" size="small" slotProps={{ htmlInput: { maxLength: 80 } }} />
          <TextField select label="Assignee" name="assignee_id" defaultValue="" size="small">
            <MenuItem value="">All assignees</MenuItem>
            <MenuItem value="unassigned">Unassigned</MenuItem>
            {users.filter((user) => user.role !== "complainant").map((user) =>
              <MenuItem key={user.id} value={user.id}>{user.full_name}</MenuItem>,
            )}
          </TextField>
          <Button variant="contained" type="submit">Filter cases</Button>
        </Box>
        {directory.error && <Button onClick={directory.reload}>Retry officer directory</Button>}
      </Paper>
      <FormControlLabel label="Show Justice Pulse scores for this page"
        control={<Checkbox checked={showRisk} onChange={(event) => setShowRisk(event.target.checked)} />} />
      <Resource state={cases}>{(result) => (
        <Paper variant="outlined">
          {result.items.length === 0
            ? <Typography sx={{ p: 2 }}>No cases match these filters.</Typography>
            : <QueueTable cases={result.items} users={users} showRisk={showRisk} />}
          <PageControls page={result} setPage={setPage} />
        </Paper>
      )}</Resource>
    </Stack>
  );
}

function QueueTable({ cases, users, showRisk }: { cases: CaseView[]; users: UserRead[]; showRisk: boolean }) {
  const api = useStaffApi();
  const risks = useResource(useCallback(async (): Promise<Record<string, RiskResult | null>> => {
    if (!showRisk) return {};
    const results = await Promise.allSettled(cases.map((item) => api.risk(item.id)));
    return Object.fromEntries(results.map((result, index) =>
      [cases[index].id, result.status === "fulfilled" ? result.value : null],
    ));
  }, [api, cases, showRisk]));
  const scores = risks.data ?? {};
  const ordered = showRisk
    ? [...cases].sort((first, second) => (scores[second.id]?.score ?? -1) - (scores[first.id]?.score ?? -1))
    : cases;

  return (
    <TableContainer>
      <Table size="small" aria-label="Case register">
        <TableHead>
          <TableRow>
            {["Reference and title", "County / category", "Status", "Assignee", "Last activity"].map((title) =>
              <TableCell key={title}>{title}</TableCell>,
            )}
            {showRisk && <TableCell>Justice Pulse</TableCell>}
          </TableRow>
        </TableHead>
        <TableBody>
          {ordered.map((item) => {
            const url = `/cases/${item.id}`;
            const risk = scores[item.id];
            return (
              <TableRow key={item.id} hover>
                <TableCell component="th" scope="row">
                  <Link component={NextLink} href={url} underline="hover">{item.reference}</Link>
                  <Typography variant="body2">{item.title}</Typography>
                </TableCell>
                <TableCell>{item.county}<br />{readable(item.category)}</TableCell>
                <TableCell><Status value={item.status} /></TableCell>
                <TableCell>{assigneeName(users, item.assignee_id)}</TableCell>
                <TableCell>{formatDateTime(item.last_activity_at)}</TableCell>
                {showRisk && <TableCell>
                  <Link component={NextLink} href={`${url}/risk`} underline="hover">
                    {risks.pending ? "Loading…" : risk ? `${risk.score} / 100` : "Open Pulse"}
                  </Link>
                  {risk?.reasons.slice(0, 2).map(({ rule, detail }) =>
                    <Typography key={rule} variant="caption" component="div">{detail}</Typography>,
                  )}
                </TableCell>}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
