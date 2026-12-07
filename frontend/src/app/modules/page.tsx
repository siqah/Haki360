import type { Metadata } from "next";

import { ModuleAvailability } from "@/components/staff/ModuleAvailability";
import { StaffPage } from "@/components/staff/workspace";

export const metadata: Metadata = { title: "Module status", robots: { index: false, follow: false } };

export default function ModulesPage() {
  return <StaffPage title="Module status"><ModuleAvailability /></StaffPage>;
}
