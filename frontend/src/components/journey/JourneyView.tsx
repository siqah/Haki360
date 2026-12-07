"use client";

import EditNoteOutlinedIcon from "@mui/icons-material/EditNoteOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";

import { ApiError } from "@/lib/api/client";
import { getJourney } from "@/lib/api/endpoints";
import type { PublicJourney } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format/date";

import { JourneyProgress } from "./JourneyProgress";

type State =
  | { kind: "loading" }
  | { kind: "found"; journey: PublicJourney }
  | { kind: "not_found" }
  | { kind: "error"; message: string };

export function JourneyView({ reference }: { reference: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // The parent keys this component by reference, so state starts as "loading"
    // for each new reference; retries reset it in the click handler.
    let cancelled = false;
    getJourney(reference)
      .then((journey) => {
        if (!cancelled) setState({ kind: "found", journey });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 404) {
          setState({ kind: "not_found" });
        } else {
          setState({
            kind: "error",
            message: error instanceof Error ? error.message : "Unable to load this case.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [reference, attempt]);

  if (state.kind === "loading") {
    return <JourneySkeleton />;
  }

  if (state.kind === "not_found") {
    return (
      <Alert severity="warning" role="alert">
        <AlertTitle>No case found</AlertTitle>
        We could not find a case with the reference <strong>{reference}</strong>. Check the
        reference and try again, or{" "}
        <Button href="/submit" size="small" startIcon={<EditNoteOutlinedIcon />}>
          report a new case
        </Button>
      </Alert>
    );
  }

  if (state.kind === "error") {
    return (
      <Alert
        severity="error"
        role="alert"
        action={
          <Button color="inherit" size="small" onClick={() => {
              setState({ kind: "loading" });
              setAttempt((n) => n + 1);
            }}>
            Retry
          </Button>
        }
      >
        {state.message}
      </Alert>
    );
  }

  const { journey } = state;
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 4 } }} aria-labelledby="journey-heading">
      <Stack spacing={3}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
        >
          <div>
            <Typography variant="overline" color="text.secondary">
              Case reference
            </Typography>
            <Typography
              id="journey-heading"
              variant="h5"
              component="h2"
              sx={{ fontFamily: "monospace", fontWeight: 700 }}
            >
              {journey.reference}
            </Typography>
          </div>
          <Chip
            label={journey.milestone_label}
            color="secondary"
            sx={{ fontWeight: 600, alignSelf: { xs: "flex-start", sm: "center" } }}
          />
        </Stack>

        <JourneyProgress milestone={journey.milestone} />

        <Divider />

        {journey.public_summary ? (
          <Typography>{journey.public_summary}</Typography>
        ) : (
          <Typography color="text.secondary">
            A public summary will appear here once an officer has reviewed your case.
          </Typography>
        )}

        <Stack direction={{ xs: "column", sm: "row" }} spacing={3} sx={{ color: "text.secondary" }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <LocationOnOutlinedIcon fontSize="small" aria-hidden />
            <Typography variant="body2">{journey.county} County</Typography>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <ScheduleOutlinedIcon fontSize="small" aria-hidden />
            <Typography variant="body2">
              Last updated{" "}
              <time dateTime={journey.updated_at}>
                {formatDateTime(journey.updated_at)}
              </time>
            </Typography>
          </Stack>
        </Stack>
      </Stack>
    </Paper>
  );
}

export function JourneySkeleton() {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 4 } }} aria-busy="true" aria-label="Loading case">
      <Stack spacing={3}>
        <Skeleton variant="text" width={240} height={40} />
        <Skeleton variant="rounded" height={72} />
        <Skeleton variant="text" />
        <Skeleton variant="text" width="60%" />
      </Stack>
    </Paper>
  );
}
