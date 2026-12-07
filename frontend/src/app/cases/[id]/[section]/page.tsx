import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CaseDecisions } from "@/components/staff/CaseWorkspace";
import { CaseEvidence, CaseParties, CaseTasks } from "@/components/staff/CaseRecords";
import { EvidenceDna, JusticePulse } from "@/components/staff/CaseIntelligence";
import { CaseNotifications, CaseProsecution } from "@/components/staff/CaseFollowUp";

type SectionProps = { params: Promise<{ section: string }> };

async function CaseSection({ params }: SectionProps) {
  const { section } = await params;
  switch (section) {
    case "parties": return <CaseParties />;
    case "evidence": return <CaseEvidence />;
    case "tasks": return <CaseTasks />;
    case "decisions": return <CaseDecisions />;
    case "risk": return <JusticePulse />;
    case "ai": return <EvidenceDna />;
    case "notifications": return <CaseNotifications />;
    case "prosecution": return <CaseProsecution />;
    default: notFound();
  }
}

export default function CaseSectionPage({ params }: SectionProps) {
  return <Suspense fallback={<p>Loading case section…</p>}><CaseSection params={params} /></Suspense>;
}
