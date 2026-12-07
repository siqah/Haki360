import type { Metadata } from "next";

import { Simulator } from "@/components/staff/Simulator";
import { OVERSIGHT_ROLES, StaffPage } from "@/components/staff/workspace";

export const metadata: Metadata = { title: "What-If Simulator", robots: { index: false, follow: false } };

export default function SimulatorPage() {
  return <StaffPage title="What-If Simulator" roles={OVERSIGHT_ROLES}><Simulator /></StaffPage>;
}
