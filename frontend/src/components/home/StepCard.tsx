import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

interface StepCardProps {
  number: number;
  icon: ReactNode;
  title: string;
  body: string;
}

export function StepCard({ number, icon, title, body }: StepCardProps) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent sx={{ p: 3 }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", mb: 2 }}>
          <Box
            aria-hidden
            sx={{
              display: "grid",
              placeItems: "center",
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: "primary.main",
              color: "secondary.main",
            }}
          >
            {icon}
          </Box>
          <Typography variant="overline" color="secondary.dark" sx={{ fontWeight: 700 }}>
            Step {number}
          </Typography>
        </Stack>
        <Typography variant="h6" component="h3" gutterBottom>
          {title}
        </Typography>
        <Typography color="text.secondary">{body}</Typography>
      </CardContent>
    </Card>
  );
}
