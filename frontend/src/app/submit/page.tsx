import EditNoteOutlinedIcon from "@mui/icons-material/EditNoteOutlined";
import Container from "@mui/material/Container";
import type { Metadata } from "next";

import { ComplaintForm } from "@/components/intake/ComplaintForm";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Report a case",
  description: "Submit a complaint to HAKI 360 and receive a case reference.",
};

export default function SubmitPage() {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 8 } }}>
      <PageHeader
        icon={<EditNoteOutlinedIcon />}
        title="Report a case"
        description="Tell us what happened. It takes about five minutes, and you will receive a reference number to track your case."
      />
      <ComplaintForm />
    </Container>
  );
}
