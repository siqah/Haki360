"use client";

import {
  Box, Button, MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography,
} from "@mui/material";
import { useState } from "react";

import { CASE_STATUSES, Panel, readable, Resource, useResource, useStaffApi } from "./workspace";

export function CountyReport() {
  const api = useStaffApi();
  const counts = useResource(api.countyCounts);
  const [status, setStatus] = useState("");
  const [county, setCounty] = useState("");

  return <Panel title="Cases by county and status" action={<Button onClick={counts.reload} disabled={counts.pending}>Refresh report</Button>}>
    <Resource state={counts}>{(items) => {
      const counties = [...new Set(items.map((item) => item.county))];
      const rows = items.filter((item) => (!status || item.status === status) && (!county || item.county === county));
      const totals = new Map<string, number>();
      for (const row of rows) totals.set(row.county, (totals.get(row.county) ?? 0) + row.count);
      const ordered = [...totals].sort((first, second) => second[1] - first[1]);
      const max = ordered[0]?.[1] || 1;

      return <>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <TextField select label="County" value={county} onChange={(event) => setCounty(event.target.value)} fullWidth>
            <MenuItem value="">All counties</MenuItem>
            {counties.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
          </TextField>
          <TextField select label="Status" value={status} onChange={(event) => setStatus(event.target.value)} fullWidth>
            <MenuItem value="">All statuses</MenuItem>
            {CASE_STATUSES.map((item) => <MenuItem key={item} value={item}>{readable(item)}</MenuItem>)}
          </TextField>
        </Stack>
        {rows.length === 0 ? <Typography>No cases match this report.</Typography> : <>
          <Box component="ul" aria-label="Case count per county" sx={{ p: 0, m: 0, listStyle: "none" }}>
            {ordered.map(([name, count]) => (
              <Box component="li" key={name} sx={{ display: "grid", gridTemplateColumns: "minmax(6rem, 1fr) 3fr 2rem", gap: 1, alignItems: "center", py: 0.5 }}>
                <Typography variant="body2">{name}</Typography>
                <Box aria-hidden="true" sx={{ bgcolor: "action.hover", borderRadius: 1 }}>
                  <Box sx={{ bgcolor: "primary.main", height: 10, width: `${count / max * 100}%`, borderRadius: 1 }} />
                </Box>
                <Typography variant="body2">{count}</Typography>
              </Box>
            ))}
          </Box>
          <TableContainer>
            <Table size="small" aria-label="County status breakdown">
              <TableHead><TableRow><TableCell>County</TableCell><TableCell>Status</TableCell><TableCell align="right">Cases</TableCell></TableRow></TableHead>
              <TableBody>{rows.map((row) => <TableRow key={`${row.county}:${row.status}`}>
                <TableCell component="th" scope="row">{row.county}</TableCell>
                <TableCell>{readable(row.status)}</TableCell>
                <TableCell align="right">{row.count}</TableCell>
              </TableRow>)}</TableBody>
            </Table>
          </TableContainer>
        </>}
      </>;
    }}</Resource>
  </Panel>;
}
