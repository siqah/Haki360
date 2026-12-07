import type { Metadata } from "next";

import { CountyReport } from "@/components/staff/CountyReport";
import { OVERSIGHT_ROLES, StaffPage } from "@/components/staff/workspace";

export const metadata: Metadata = { title: "County reports", robots: { index: false, follow: false } };

export default function ReportsPage() {
  return <StaffPage title="County reports" roles={OVERSIGHT_ROLES}><CountyReport /></StaffPage>;
}
