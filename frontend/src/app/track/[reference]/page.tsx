import TravelExploreOutlinedIcon from "@mui/icons-material/TravelExploreOutlined";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import type { Metadata } from "next";
import { Suspense } from "react";

import { JourneySkeleton, JourneyView } from "@/components/journey/JourneyView";
import { TrackSearchForm } from "@/components/journey/TrackSearchForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { normalizeReference } from "@/lib/validation/reference";

export const metadata: Metadata = {
  title: "Case progress",
  // Case references should not end up in search engine indexes.
  robots: { index: false, follow: false },
};

type Params = Promise<{ reference: string }>;

async function TrackResult({ params }: { params: Params }) {
  const { reference: raw } = await params;
  const reference = normalizeReference(raw);
  return (
    <Stack spacing={3}>
      <TrackSearchForm key={`form-${reference}`} defaultReference={reference} />
      <JourneyView key={reference} reference={reference} />
    </Stack>
  );
}

export default function TrackReferencePage({ params }: { params: Params }) {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 8 } }}>
      <PageHeader
        icon={<TravelExploreOutlinedIcon />}
        title="Case progress"
        description="Only public milestones are shown here. Private details of your case stay with the investigating team."
      />
      {/* Awaiting route params is request-time data, so it must sit inside Suspense. */}
      <Suspense fallback={<JourneySkeleton />}>
        <TrackResult params={params} />
      </Suspense>
    </Container>
  );
}
