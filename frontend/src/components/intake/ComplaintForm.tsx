"use client";

import SendIcon from "@mui/icons-material/Send";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import CircularProgress from "@mui/material/CircularProgress";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { ApiError } from "@/lib/api/client";
import { submitPublicComplaint } from "@/lib/api/endpoints";
import type { IntakeResult, PublicIntake } from "@/lib/api/types";
import { CATEGORIES, COUNTIES } from "@/lib/constants/kenya";
import {
  COMPLAINT_LIMITS,
  validateComplaint,
  type ComplaintErrors,
  type ComplaintField,
} from "@/lib/validation/complaint";

import { ComplaintSuccess } from "./ComplaintSuccess";

const EMPTY: PublicIntake = {
  title: "",
  summary: "",
  county: "",
  category: "",
  complainant_name: "",
  complainant_contact: "",
  consent_given: false,
};

// Order used to move focus to the first invalid field.
const FIELD_ORDER: ComplaintField[] = [
  "title",
  "summary",
  "county",
  "category",
  "complainant_name",
  "complainant_contact",
  "consent_given",
];

export function ComplaintForm() {
  const [values, setValues] = useState<PublicIntake>(EMPTY);
  const [errors, setErrors] = useState<ComplaintErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [result, setResult] = useState<IntakeResult | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const update =
    (field: ComplaintField) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const value =
        field === "consent_given"
          ? (event.target as HTMLInputElement).checked
          : event.target.value;
      setValues((prev) => ({ ...prev, [field]: value }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const found = validateComplaint(values);
    setErrors(found);
    const firstInvalid = FIELD_ORDER.find((field) => found[field]);
    if (firstInvalid) {
      formRef.current
        ?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)
        ?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitPublicComplaint({
        ...values,
        title: values.title.trim(),
        summary: values.summary.trim(),
        complainant_name: values.complainant_name.trim(),
        complainant_contact: values.complainant_contact.trim(),
      });
      setResult(response);
      // Clear the draft so a back navigation does not show stale data.
      setValues(EMPTY);
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : "Something went wrong while submitting. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <ComplaintSuccess
        reference={result.case.reference}
        onReset={() => {
          setResult(null);
          setErrors({});
        }}
      />
    );
  }

  const fieldError = (field: ComplaintField) => ({
    error: Boolean(errors[field]),
    helperText: errors[field],
  });

  return (
    <Paper
      component="form"
      variant="outlined"
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      aria-busy={submitting}
      sx={{ p: { xs: 2.5, md: 4 } }}
    >
      <Stack spacing={4}>
        {serverError && (
          <Alert severity="error" role="alert">
            {serverError}
          </Alert>
        )}

        <Stack spacing={2.5} component="fieldset" sx={{ border: 0, p: 0, m: 0 }}>
          <Typography component="legend" variant="h6" sx={{ mb: 1 }}>
            What happened
          </Typography>
          <TextField
            name="title"
            label="Short title"
            placeholder="e.g. Unpaid wages at a depot"
            value={values.title}
            onChange={update("title")}
            required
            slotProps={{ htmlInput: { maxLength: COMPLAINT_LIMITS.titleMax } }}
            {...fieldError("title")}
          />
          <TextField
            name="summary"
            label="Describe what happened"
            placeholder="Include when and where it happened, who was involved and what you would like done."
            value={values.summary}
            onChange={update("summary")}
            required
            multiline
            minRows={5}
            slotProps={{ htmlInput: { maxLength: COMPLAINT_LIMITS.summaryMax } }}
            error={Boolean(errors.summary)}
            helperText={
              errors.summary ??
              `${values.summary.trim().length} / ${COMPLAINT_LIMITS.summaryMax} characters`
            }
          />
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                name="county"
                label="County"
                select
                value={values.county}
                onChange={update("county")}
                required
                slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
                {...fieldError("county")}
              >
                <option value="" disabled>
                  Select a county
                </option>
                {COUNTIES.map((county) => (
                  <option key={county} value={county}>
                    {county}
                  </option>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                name="category"
                label="Type of complaint"
                select
                value={values.category}
                onChange={update("category")}
                required
                slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
                {...fieldError("category")}
              >
                <option value="" disabled>
                  Select a type
                </option>
                {CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </Stack>

        <Stack spacing={2.5} component="fieldset" sx={{ border: 0, p: 0, m: 0 }}>
          <Typography component="legend" variant="h6" sx={{ mb: 1 }}>
            Your details
          </Typography>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                name="complainant_name"
                label="Full name"
                autoComplete="name"
                value={values.complainant_name}
                onChange={update("complainant_name")}
                required
                {...fieldError("complainant_name")}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                name="complainant_contact"
                label="Phone number or email"
                autoComplete="tel"
                value={values.complainant_contact}
                onChange={update("complainant_contact")}
                required
                error={Boolean(errors.complainant_contact)}
                helperText={
                  errors.complainant_contact ?? "We only use this to update you about your case."
                }
              />
            </Grid>
          </Grid>
        </Stack>

        <FormControl error={Boolean(errors.consent_given)} required>
          <FormControlLabel
            control={
              <Checkbox
                name="consent_given"
                checked={values.consent_given}
                onChange={update("consent_given")}
                slotProps={{
                  input: {
                    "aria-describedby": errors.consent_given ? "consent-error" : undefined,
                  },
                }}
              />
            }
            label="I consent to HAKI 360 storing these details and contacting me about this case."
          />
          {errors.consent_given && (
            <FormHelperText id="consent-error">{errors.consent_given}</FormHelperText>
          )}
        </FormControl>

        <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={submitting}
            endIcon={
              submitting ? <CircularProgress size={18} color="inherit" /> : <SendIcon />
            }
          >
            {submitting ? "Submitting" : "Submit complaint"}
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
}
