import type { Metadata } from "next";

import { UserAdministration } from "@/components/staff/UserAdministration";
import { OVERSIGHT_ROLES, StaffPage } from "@/components/staff/workspace";

export const metadata: Metadata = { title: "Users", robots: { index: false, follow: false } };

export default function UsersPage() {
  return <StaffPage title="Users" roles={OVERSIGHT_ROLES}><UserAdministration /></StaffPage>;
}
