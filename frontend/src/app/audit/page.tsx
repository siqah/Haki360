import type { Metadata } from "next";
import { Suspense } from "react";

import { AuditLedger } from "@/components/staff/AuditLedger";
import { StaffPage } from "@/components/staff/workspace";

export const metadata: Metadata = { title: "Integrity Ledger", robots: { index: false, follow: false } };

type AuditProps = { searchParams: Promise<{ case?: string | string[] }> };

async function AuditContent({
  searchParams,
}: AuditProps) {
  const { case: filter } = await searchParams;
  const caseId = typeof filter === "string" ? filter : "";
  return <AuditLedger key={caseId} caseId={caseId} />;
}

export default function AuditPage({ searchParams }: AuditProps) {
  return <StaffPage title="Integrity Ledger">
    <Suspense fallback={<p>Loading audit events…</p>}><AuditContent searchParams={searchParams} /></Suspense>
  </StaffPage>;
}
