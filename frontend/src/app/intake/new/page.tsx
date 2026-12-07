import type { Metadata } from "next";

import { IntakeWorkspace } from "@/components/staff/IntakeWorkspace";
import { StaffPage } from "@/components/staff/workspace";

export const metadata: Metadata = { title: "Staff intake", robots: { index: false, follow: false } };

export default function IntakePage() {
  return <StaffPage title="Complaint intake"><IntakeWorkspace /></StaffPage>;
}
