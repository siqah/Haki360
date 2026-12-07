import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AssignmentIndOutlinedIcon from "@mui/icons-material/AssignmentIndOutlined";
import EditNoteOutlinedIcon from "@mui/icons-material/EditNoteOutlined";
import GavelOutlinedIcon from "@mui/icons-material/GavelOutlined";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import ManageSearchOutlinedIcon from "@mui/icons-material/ManageSearchOutlined";
import PolicyOutlinedIcon from "@mui/icons-material/PolicyOutlined";
import SearchIcon from "@mui/icons-material/Search";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { FeatureCard } from "@/components/home/FeatureCard";
import { StepCard } from "@/components/home/StepCard";

const STEPS = [
  {
    icon: <EditNoteOutlinedIcon />,
    title: "Report",
    body: "Tell us what happened in a few minutes. You receive a case reference straight away.",
  },
  {
    icon: <AssignmentIndOutlinedIcon />,
    title: "Investigate",
    body: "A trained officer is assigned to your case, gathers evidence and keeps the file moving.",
  },
  {
    icon: <GavelOutlinedIcon />,
    title: "Decide",
    body: "A recorded decision is made and you are notified. Track every stage with your reference.",
  },
] as const;

const FEATURES = [
  {
    icon: <InsightsOutlinedIcon />,
    title: "Justice Pulse",
    body: "Risk scoring flags cases that are stalling, unassigned or overdue before they are forgotten.",
  },
  {
    icon: <ManageSearchOutlinedIcon />,
    title: "Evidence DNA",
    body: "AI suggests key facts from evidence with exact citations, and an officer always confirms them.",
  },
  {
    icon: <VerifiedUserOutlinedIcon />,
    title: "Integrity Ledger",
    body: "Every action is written to a hash-chained ledger, so tampering with the record can be detected.",
  },
  {
    icon: <LockOutlinedIcon />,
    title: "Privacy first",
    body: "The public tracker shows only safe milestones. Witness details and internal notes stay internal.",
  },
] as const;

export default function HomePage() {
  return (
    <>
      <Box
        component="section"
        aria-labelledby="hero-heading"
        sx={{
          bgcolor: "primary.main",
          color: "primary.contrastText",
          pt: { xs: 8, md: 12 },
          pb: { xs: 10, md: 14 },
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Container maxWidth="lg">
          <Stack spacing={3} sx={{ maxWidth: 720 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", color: "secondary.main" }}>
              <PolicyOutlinedIcon fontSize="small" />
              <Typography variant="overline" sx={{ letterSpacing: "0.15em", fontWeight: 600 }}>
                Access to justice for every Kenyan
              </Typography>
            </Stack>
            <Typography
              id="hero-heading"
              variant="h2"
              component="h1"
              sx={{ fontSize: { xs: "2.25rem", md: "3.5rem" } }}
            >
              Report an injustice. Follow it all the way to a decision.
            </Typography>
            <Typography variant="h6" component="p" sx={{ fontWeight: 400, opacity: 0.85 }}>
              HAKI 360 connects complainants with investigators and decision makers, and keeps
              you informed at every step.
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ pt: 1 }}>
              <Button
                href="/submit"
                size="large"
                variant="contained"
                color="secondary"
                endIcon={<ArrowForwardIcon />}
              >
                Report a case
              </Button>
              <Button
                href="/track"
                size="large"
                variant="outlined"
                color="inherit"
                startIcon={<SearchIcon />}
              >
                Track a case
              </Button>
            </Stack>
          </Stack>
        </Container>
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            right: { xs: -120, md: -60 },
            bottom: -120,
            width: { xs: 280, md: 420 },
            height: { xs: 280, md: 420 },
            borderRadius: "50%",
            border: "48px solid",
            borderColor: "secondary.main",
            opacity: 0.18,
          }}
        />
      </Box>

      <Container component="section" maxWidth="lg" aria-labelledby="steps-heading" sx={{ py: { xs: 8, md: 10 } }}>
        <Typography id="steps-heading" variant="h4" component="h2" sx={{ mb: 1 }}>
          How it works
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 5, maxWidth: 640 }}>
          Three clear stages, and you can check where your case is at any time.
        </Typography>
        <Grid container spacing={3} component="ol" sx={{ listStyle: "none", p: 0, m: 0 }}>
          {STEPS.map((step, index) => (
            <Grid key={step.title} size={{ xs: 12, md: 4 }} component="li">
              <StepCard number={index + 1} {...step} />
            </Grid>
          ))}
        </Grid>
      </Container>

      <Box component="section" aria-labelledby="features-heading" sx={{ bgcolor: "background.paper", py: { xs: 8, md: 10 } }}>
        <Container maxWidth="lg">
          <Typography id="features-heading" variant="h4" component="h2" sx={{ mb: 1 }}>
            Built for accountability
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 5, maxWidth: 640 }}>
            Tools that help officers act on time, and records that the public can trust.
          </Typography>
          <Grid container spacing={3}>
            {FEATURES.map((feature) => (
              <Grid key={feature.title} size={{ xs: 12, sm: 6, md: 3 }}>
                <FeatureCard {...feature} />
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>
    </>
  );
}
