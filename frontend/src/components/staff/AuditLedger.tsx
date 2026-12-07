"use client";

import {
  Alert, Box, Button, Link, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography,
} from "@mui/material";
import NextLink from "next/link";
import { useState } from "react";

import type { AuditVerification } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format/date";

import { ActionForm, dateInput, Panel, readable, Resource, useResource, useStaffApi } from "./workspace";

export function AuditLedger({ caseId }: { caseId: string }) {
  const api = useStaffApi();
  const events = useResource(api.auditEvents);
  const directory = useResource(api.directory);
  const [caseFilter, setCaseFilter] = useState(caseId);
  const [actor, setActor] = useState("");
  const [action, setAction] = useState("");
  const [date, setDate] = useState("");
  const [verification, setVerification] = useState<AuditVerification>();
  const people = new Map(directory.data?.map((person) => [person.id, person.full_name]));

  return (
    <Stack spacing={2}>
      <Panel title="Verify hash chain">
        {verification && <Alert severity={verification.valid ? "success" : "error"}>
          {verification.valid
            ? `Chain valid. Checked ${verification.checked} events.`
            : `Chain verification failed at event ${verification.broken_at}.`}
        </Alert>}
        <ActionForm label="Verify integrity" run={async () => {
          setVerification(undefined);
          setVerification(await api.verifyAudit());
        }} />
      </Panel>
      <Panel title="Recent events" action={<Button onClick={events.reload} disabled={events.pending}>Refresh events</Button>}>
        <Typography color="text.secondary">Filters apply to the latest 200 events.</Typography>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
          <TextField label="Case ID" value={caseFilter} onChange={(event) => setCaseFilter(event.target.value)} size="small" fullWidth />
          <TextField label="Actor name or ID" value={actor} onChange={(event) => setActor(event.target.value)} size="small" fullWidth />
          <TextField label="Action" value={action} onChange={(event) => setAction(event.target.value)} size="small" fullWidth />
          <TextField label="Date (EAT)" type="date" value={date} onChange={(event) => setDate(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }} size="small" fullWidth />
        </Stack>
        <Resource state={events}>{(items) => {
          const displayed = items.filter((item) => {
            const id = item.case_id ?? (item.entity_type === "case" ? item.entity_id : "");
            const actorName = item.actor_id ? people.get(item.actor_id) ?? "" : "System";
            const actorText = `${actorName} ${item.actor_id ?? ""}`.toLowerCase();
            return (!caseFilter.trim() || id.includes(caseFilter.trim())) &&
              actorText.includes(actor.trim().toLowerCase()) &&
              item.action.toLowerCase().includes(action.trim().toLowerCase()) &&
              (!date || dateInput(item.created_at).startsWith(date));
          });
          if (!displayed.length) return <Typography>No events match these filters.</Typography>;
          return (
            <TableContainer>
              <Table size="small" aria-label="Audit events">
                <TableHead><TableRow>
                  {["Time (EAT)", "Action", "Actor", "Record", "Hash links"].map((heading) => <TableCell key={heading}>{heading}</TableCell>)}
                </TableRow></TableHead>
                <TableBody>
                  {displayed.map((item) => {
                    const relatedCase = item.case_id ?? (item.entity_type === "case" ? item.entity_id : null);
                    return (
                      <TableRow key={item.event_id}>
                        <TableCell>{formatDateTime(item.created_at)}</TableCell>
                        <TableCell component="th" scope="row">{item.action}</TableCell>
                        <TableCell>{item.actor_id ? people.get(item.actor_id) ?? item.actor_id : "System"}</TableCell>
                        <TableCell>
                          {readable(item.entity_type)}
                          {relatedCase && <> · <Link component={NextLink} href={`/cases/${encodeURIComponent(relatedCase)}`}>Open case</Link></>}
                          <Typography variant="caption" component="div">{item.entity_id}</Typography>
                        </TableCell>
                        <TableCell>
                          <Box component="details" sx={{ minWidth: 100 }}>
                            <summary>Event {item.id}</summary>
                            <Typography variant="caption" component="div" sx={{ overflowWrap: "anywhere", minWidth: 150 }}>
                              Previous hash {item.previous_hash}
                            </Typography>
                            <Typography variant="caption" component="div" sx={{ overflowWrap: "anywhere" }}>
                              Event hash {item.event_hash}
                            </Typography>
                          </Box>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          );
        }}</Resource>
      </Panel>
    </Stack>
  );
}
