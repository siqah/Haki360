import type { Metadata } from "next";

import { CaseQueue } from "@/components/staff/CaseQueue";
import { StaffPage } from "@/components/staff/workspace";

export const metadata: Metadata = {
  title: "Cases",
  robots: { index: false, follow: false },
};

export default function CasesPage() {
  return <StaffPage title="Case register"><CaseQueue /></StaffPage>;
}
