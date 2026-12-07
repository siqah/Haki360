"use client";

import { Alert, Button, Checkbox, FormControlLabel, MenuItem, Stack, TextField, Typography } from "@mui/material";
import Link from "next/link";
import { useState } from "react";

import type { IntakeResult } from "@/lib/api/types";
import { CATEGORIES, COUNTIES } from "@/lib/constants/kenya";

import { ActionForm, field, Panel, UserSelect, useResource, useStaffApi } from "./workspace";

export function IntakeWorkspace() {
  const [mode, setMode] = useState<"staff" | "email">("staff");
  const [result, setResult] = useState<IntakeResult>();
  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} aria-label="Intake channel">
        <Button variant={mode === "staff" ? "contained" : "outlined"} aria-pressed={mode === "staff"}
          onClick={() => { setMode("staff"); setResult(undefined); }}>Staff-assisted</Button>
        <Button variant={mode === "email" ? "contained" : "outlined"} aria-pressed={mode === "email"}
          onClick={() => { setMode("email"); setResult(undefined); }}>Email capture</Button>
      </Stack>
      {result ? <Panel title="Complaint registered">
        <Alert severity="success">Case reference {result.case.reference}</Alert>
        {result.possible_duplicates.length > 0 && <Alert severity="warning">
          Possible duplicate references {result.possible_duplicates.join(", ")}. Check the register before proceeding.
        </Alert>}
        <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
          <Button component={Link} href={`/cases/${result.case.id}`} variant="contained">Open case</Button>
          <Button onClick={() => setResult(undefined)}>Register another complaint</Button>
        </Stack>
      </Panel> : <IntakeForm key={mode} mode={mode} onRegistered={setResult} />}
    </Stack>
  );
}

function IntakeForm({ mode, onRegistered }: { mode: "staff" | "email"; onRegistered: (result: IntakeResult) => void }) {
  const api = useStaffApi();
  const directory = useResource(api.directory);
  const isEmail = mode === "email";
  return (
    <Panel title={isEmail ? "Capture a complaint email" : "Register a staff-assisted complaint"}>
      {isEmail && <Typography color="text.secondary">Paste the email received by staff. The case starts with consent outstanding.</Typography>}
      <ActionForm label="Register complaint" run={async (data) => {
        const title = field(data, "title");
        const summary = field(data, "summary");
        const county = field(data, "county");
        const category = field(data, "category");
        if (title.length < 3 || !summary || !county || category.length < 2) {
          throw new Error("Enter a title, description, county and category.");
        }
        if (isEmail) {
          onRegistered(await api.emailIntake({
            sender: field(data, "sender"), subject: title, body: summary,
            county, category,
          }));
          return;
        }
        const safeSummary = field(data, "public_summary");
        const name = field(data, "complainant_name");
        const contact = field(data, "complainant_contact");
        if (!safeSummary || !name || !contact || !data.has("consent_given")) {
          throw new Error("Enter a public-safe summary, name and contact, and confirm consent.");
        }
        onRegistered(await api.staffIntake({
          title, summary, county, category, public_summary: safeSummary,
          complainant_name: name, complainant_contact: contact, consent_given: true,
          respondent_name: field(data, "respondent_name") || null,
          complainant_user_id: field(data, "complainant_user_id") || null,
        }));
      }}>
        {isEmail && <TextField name="sender" type="email" label="Sender email" required />}
        <TextField name="title" label={isEmail ? "Email subject" : "Case title"} required
          slotProps={{ htmlInput: { minLength: 3, maxLength: 300 } }} />
        <TextField name="summary" label={isEmail ? "Email body" : "Complaint details"} required multiline minRows={4} />
        <TextField select name="county" label="County" defaultValue={isEmail ? "Nairobi" : ""} required>
          <MenuItem value="">Choose a county</MenuItem>
          {COUNTIES.map((county) => <MenuItem key={county} value={county}>{county}</MenuItem>)}
        </TextField>
        <TextField name="category" label="Category" defaultValue={isEmail ? "general" : ""}
          required helperText="Use an existing category or enter a new one."
          slotProps={{ htmlInput: { list: "intake-categories", minLength: 2, maxLength: 80 } }} />
        <datalist id="intake-categories">
          {CATEGORIES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </datalist>
        {!isEmail && <>
          <TextField name="public_summary" label="Public tracking summary" required
            helperText="Shown to anyone with the case reference. Keep names, contacts and allegations out." />
          <TextField name="complainant_name" label="Complainant name" required slotProps={{ htmlInput: { maxLength: 200 } }} />
          <TextField name="complainant_contact" label="Complainant phone or email" required />
          <TextField name="respondent_name" label="Respondent name" slotProps={{ htmlInput: { maxLength: 200 } }} />
          <UserSelect users={(directory.data ?? []).filter((user) => user.role === "complainant")}
            name="complainant_user_id" label="Linked complainant account" empty="No linked account" />
          <FormControlLabel control={<Checkbox name="consent_given" required />} label="The complainant consented to the use of these details." />
        </>}
      </ActionForm>
    </Panel>
  );
}
