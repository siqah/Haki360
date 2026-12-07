import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { BrandMark } from "./BrandMark";

export function SiteFooter() {
  return (
    <Box component="footer" sx={{ bgcolor: "primary.main", color: "primary.contrastText", py: 5, mt: 8 }}>
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={3}
          sx={{ justifyContent: "space-between", alignItems: { md: "center" } }}
        >
          <Stack spacing={1}>
            <BrandMark />
            <Typography variant="body2" sx={{ opacity: 0.8, maxWidth: 420 }}>
              Access to justice, from complaint to decision. Every action on a case is recorded
              in a tamper-evident ledger.
            </Typography>
          </Stack>
          <Stack direction="row" spacing={3} component="nav" aria-label="Footer">
            <Link href="/submit" color="inherit" underline="hover">
              Report a case
            </Link>
            <Link href="/track" color="inherit" underline="hover">
              Track a case
            </Link>
            <Link href="/login" color="inherit" underline="hover">
              Staff sign in
            </Link>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
