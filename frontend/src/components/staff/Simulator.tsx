"use client";

import { Alert, Box, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useCallback, useState } from "react";

import type { SimulationResult } from "@/lib/api/types";

import { ActionForm, field, Panel, Resource, useResource, useStaffApi } from "./workspace";

export function Simulator() {
  const api = useStaffApi();
  const [result, setResult] = useState<SimulationResult>();
  const baseline = useResource(useCallback(() => api.simulate({
    extra_cases: 0, reassign_from_id: null, reassign_to_id: null, reassign_count: 0,
  }), [api]));
  return (
    <Stack spacing={2}>
      <Alert severity="info">Read-only scenario using current assignments. The seeded demo contains fictional cases.</Alert>
      <Panel title="Workload scenario">
        <Resource state={baseline}>{({ baseline: officers }) => officers.length ? (
          <ActionForm label="Run simulation" run={async (data) => {
            const extra = Number(field(data, "extra_cases"));
            const count = Number(field(data, "reassign_count"));
            const from = field(data, "reassign_from_id") || null;
            const to = field(data, "reassign_to_id") || null;
            if (![extra, count].every((value) => Number.isSafeInteger(value) && value >= 0)) {
              throw new Error("Enter whole, non-negative case counts.");
            }
            if (count > 0 && (!from || !to || from === to)) {
              throw new Error("For a reassignment, choose two different officers.");
            }
            if (extra + count === 0) throw new Error("Enter the number of cases to add or reassign.");
            setResult(await api.simulate({
              extra_cases: extra, reassign_count: count,
              reassign_from_id: count > 0 ? from : null, reassign_to_id: to,
            }));
          }}>
            <TextField name="extra_cases" label="Additional cases" type="number" defaultValue={0}
              slotProps={{ htmlInput: { min: 0, step: 1 } }} />
            <TextField select name="reassign_from_id" label="Reassign from" defaultValue="">
              <MenuItem value="">Choose source officer</MenuItem>
              {officers.map((officer) => <MenuItem key={officer.officer_id} value={officer.officer_id}>
                {officer.name} ({officer.open_cases} open)
              </MenuItem>)}
            </TextField>
            <TextField select name="reassign_to_id" label="Destination officer" defaultValue=""
              helperText="If no officer is selected for additional cases, the simulator uses the first officer.">
              <MenuItem value="">Choose destination officer</MenuItem>
              {officers.map((officer) => <MenuItem key={officer.officer_id} value={officer.officer_id}>{officer.name}</MenuItem>)}
            </TextField>
            <TextField name="reassign_count" label="Cases to reassign" type="number" defaultValue={0}
              slotProps={{ htmlInput: { min: 0, step: 1 } }} />
          </ActionForm>
        ) : <Typography>No officers are available for a simulation.</Typography>}</Resource>
      </Panel>
      {result && <Comparison result={result} />}
    </Stack>
  );
}

function Comparison({ result }: { result: SimulationResult }) {
  const maximum = Math.max(1, ...[...result.baseline, ...result.scenario].map((officer) => officer.open_cases));
  const proposed = new Map(result.scenario.map((officer) => [officer.officer_id, officer.open_cases]));
  return (
    <Panel title="Open cases by officer">
      <Typography color="text.secondary">Each pair compares the current workload with the simulated workload.</Typography>
      {result.baseline.map((officer) => {
        const scenario = proposed.get(officer.officer_id) ?? officer.open_cases;
        return (
          <Stack key={officer.officer_id} spacing={0.5}>
            <Typography component="h3" variant="subtitle1">{officer.name}</Typography>
            {[
              { label: "Current", count: officer.open_cases, color: "primary.main" },
              { label: "Scenario", count: scenario, color: "secondary.main" },
            ].map(({ label, count, color }) => (
              <Box key={label} sx={{ display: "grid", gridTemplateColumns: "5rem 1fr minmax(2rem, auto)", gap: 1, alignItems: "center" }}>
                <Typography variant="body2">{label}</Typography>
                <Box aria-hidden="true" sx={{ bgcolor: "action.hover", borderRadius: 1 }}>
                  <Box sx={{ bgcolor: color, width: `${count / maximum * 100}%`, height: 10, borderRadius: 1 }} />
                </Box>
                <Typography variant="body2">{count}</Typography>
              </Box>
            ))}
          </Stack>
        );
      })}
    </Panel>
  );
}
