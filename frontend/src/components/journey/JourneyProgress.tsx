import AssignmentTurnedInOutlinedIcon from "@mui/icons-material/AssignmentTurnedInOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import GavelOutlinedIcon from "@mui/icons-material/GavelOutlined";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";
import Box from "@mui/material/Box";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import type { StepIconProps } from "@mui/material/StepIcon";
import type { ReactElement } from "react";

import type { MilestoneKey } from "@/lib/api/types";

export const MILESTONES: { key: MilestoneKey; label: string; icon: ReactElement }[] = [
  { key: "received", label: "Received", icon: <InboxOutlinedIcon fontSize="small" /> },
  { key: "in_progress", label: "In progress", icon: <FactCheckOutlinedIcon fontSize="small" /> },
  { key: "decision", label: "Decision", icon: <GavelOutlinedIcon fontSize="small" /> },
  { key: "closed", label: "Closed", icon: <AssignmentTurnedInOutlinedIcon fontSize="small" /> },
];

function MilestoneIcon({ active, completed, icon }: StepIconProps) {
  const milestone = MILESTONES[Number(icon) - 1];
  const reached = active || completed;
  return (
    <Box
      sx={{
        display: "grid",
        placeItems: "center",
        width: 40,
        height: 40,
        borderRadius: "50%",
        border: 2,
        borderColor: reached ? "primary.main" : "divider",
        bgcolor: active ? "secondary.main" : completed ? "primary.main" : "background.paper",
        color: active ? "primary.main" : completed ? "secondary.main" : "text.disabled",
      }}
    >
      {milestone?.icon}
    </Box>
  );
}

export function JourneyProgress({ milestone }: { milestone: MilestoneKey }) {
  const activeIndex = MILESTONES.findIndex((item) => item.key === milestone);
  const isFinal = milestone === "closed";

  return (
    <Stepper
      activeStep={isFinal ? MILESTONES.length : activeIndex}
      alternativeLabel
      aria-label="Case progress"
      component="ol"
      sx={{ p: 0, m: 0, listStyle: "none" }}
    >
      {MILESTONES.map((item, index) => {
        const current = index === activeIndex;
        return (
          <Step key={item.key} component="li" aria-current={current ? "step" : undefined}>
            <StepLabel slots={{ stepIcon: MilestoneIcon }}>
              {item.label}
              <Box component="span" sx={visuallyHidden}>
                {current ? " (current stage)" : index < activeIndex ? " (completed)" : ""}
              </Box>
            </StepLabel>
          </Step>
        );
      })}
    </Stepper>
  );
}

const visuallyHidden = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
} as const;
