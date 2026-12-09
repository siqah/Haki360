import type { Metadata } from "next";

import { TriageAdvisory } from "@/components/staff/TriageAdvisory";
import { STAFF_ROLES, StaffPage } from "@/components/staff/workspace";

export const metadata: Metadata = { title: "ACC Triage", robots: { index: false, follow: false } };

export default function TriagePage() {
  return (
    <StaffPage title="ACC Triage Advisory" roles={STAFF_ROLES}>
      <TriageAdvisory />
    </StaffPage>
  );
}
