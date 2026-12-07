"use client";

import ConstructionOutlinedIcon from "@mui/icons-material/ConstructionOutlined";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";

import { useAuth } from "@/lib/auth/AuthProvider";

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrator",
  supervisor: "Supervisor",
  investigator: "Investigator",
  intake_officer: "Intake officer",
  complainant: "Complainant",
};

export function StaffWelcome() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <Alert severity="info" icon={<ConstructionOutlinedIcon />}>
      <AlertTitle>
        Signed in as {user.full_name} ({ROLE_LABELS[user.role] ?? user.role})
      </AlertTitle>
      The case list and case workspace are the next milestone.
    </Alert>
  );
}
