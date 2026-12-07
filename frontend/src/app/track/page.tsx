import TravelExploreOutlinedIcon from "@mui/icons-material/TravelExploreOutlined";
import Container from "@mui/material/Container";
import type { Metadata } from "next";

import { TrackSearchForm } from "@/components/journey/TrackSearchForm";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Track a case",
  description: "Check the progress of your HAKI 360 case with your reference number.",
};

export default function TrackPage() {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 8 } }}>
      <PageHeader
        icon={<TravelExploreOutlinedIcon />}
        title="Track a case"
        description="Enter the reference number you received when you reported your case."
      />
      <TrackSearchForm />
    </Container>
  );
}
