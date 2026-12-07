import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import type { Metadata } from "next";
import { Suspense } from "react";

import { RequireAuth } from "@/components/auth/RequireAuth";
import { StaffWelcome } from "@/components/auth/StaffWelcome";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Cases",
  robots: { index: false, follow: false },
};

// Placeholder until the Phase 2 case list lands (see STATUS.md).
export default function CasesPage() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }}>
      <PageHeader
        icon={<FolderOpenOutlinedIcon />}
        title="Cases"
        description="Your staff workspace."
      />
      <Suspense fallback={<CircularProgress aria-label="Loading" />}>
        <RequireAuth>
          <StaffWelcome />
        </RequireAuth>
      </Suspense>
    </Container>
  );
}
