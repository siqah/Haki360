import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Staff sign in",
  robots: { index: false, follow: false },
};

const showDemoHint = process.env.NODE_ENV !== "production";

export default function LoginPage() {
  return (
    <Container maxWidth="xs" sx={{ py: { xs: 6, md: 10 } }}>
      <Paper variant="outlined" sx={{ p: { xs: 3, md: 4 } }}>
        <Stack spacing={1} sx={{ alignItems: "center", textAlign: "center", mb: 4 }}>
          <Box
            aria-hidden
            sx={{
              display: "grid",
              placeItems: "center",
              width: 56,
              height: 56,
              borderRadius: 2,
              bgcolor: "primary.main",
              color: "secondary.main",
              mb: 1,
            }}
          >
            <AdminPanelSettingsOutlinedIcon />
          </Box>
          <Typography variant="h5" component="h1">
            Staff sign in
          </Typography>
          <Typography variant="body2" color="text.secondary">
            For intake officers, investigators, supervisors and administrators.
          </Typography>
        </Stack>

        {/* useSearchParams reads request-time data, so the form sits inside Suspense. */}
        <Suspense fallback={<Skeleton variant="rounded" height={220} />}>
          <LoginForm />
        </Suspense>
      </Paper>

      {showDemoHint && (
        <Alert severity="info" icon={<InfoOutlinedIcon />} sx={{ mt: 3 }}>
          Demo account: <strong>sam.supervisor@haki360.co.ke</strong> with password{" "}
          <strong>Demo1234!</strong> (seed the backend first).
        </Alert>
      )}
    </Container>
  );
}
