import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { CaseWorkspace } from "@/components/staff/CaseWorkspace";
import { StaffPage } from "@/components/staff/workspace";

export const metadata: Metadata = { title: "Case workspace", robots: { index: false, follow: false } };

type CaseLayoutProps = { children: ReactNode; params: Promise<{ id: string }> };

async function CaseContent({
  children, params,
}: CaseLayoutProps) {
  const { id } = await params;
  return <CaseWorkspace id={id}>{children}</CaseWorkspace>;
}

export default function CaseLayout({ children, params }: CaseLayoutProps) {
  return <StaffPage title="Case workspace">
    <Suspense fallback={<p>Loading case workspace…</p>}>
      <CaseContent params={params}>{children}</CaseContent>
    </Suspense>
  </StaffPage>;
}
