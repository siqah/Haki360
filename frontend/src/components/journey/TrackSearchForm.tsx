"use client";

import SearchIcon from "@mui/icons-material/Search";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { isValidReference, normalizeReference } from "@/lib/validation/reference";

interface TrackSearchFormProps {
  defaultReference?: string;
}

export function TrackSearchForm({ defaultReference = "" }: TrackSearchFormProps) {
  const router = useRouter();
  const [reference, setReference] = useState(defaultReference);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidReference(reference)) {
      setError("Enter a reference in the format HAKI-2026-000021.");
      return;
    }
    setError(null);
    router.push(`/track/${encodeURIComponent(normalizeReference(reference))}`);
  };

  return (
    <Paper
      component="form"
      role="search"
      variant="outlined"
      onSubmit={handleSubmit}
      noValidate
      sx={{ p: { xs: 2, md: 3 } }}
    >
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: "flex-start" }}>
        <TextField
          name="reference"
          label="Case reference"
          placeholder="HAKI-2026-000021"
          value={reference}
          onChange={(event) => {
            setReference(event.target.value);
            if (error) setError(null);
          }}
          error={Boolean(error)}
          helperText={error ?? "You received this reference when you reported your case."}
          autoComplete="off"
          slotProps={{ htmlInput: { spellCheck: false, autoCapitalize: "characters" } }}
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          startIcon={<SearchIcon />}
          sx={{ flexShrink: 0, height: 56, width: { xs: "100%", sm: "auto" } }}
        >
          Track case
        </Button>
      </Stack>
    </Paper>
  );
}
