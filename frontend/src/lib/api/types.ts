/**
 * Types mirroring the backend Pydantic schemas.
 *
 * Source of truth: backend/app/modules/** /schemas.py.
 * When the backend is running these can be regenerated with:
 *   npx openapi-typescript http://localhost:8000/openapi.json -o src/lib/api/openapi.d.ts
 */

export type Role =
  | "admin"
  | "supervisor"
  | "investigator"
  | "intake_officer"
  | "complainant";

export type CaseStatus =
  | "draft"
  | "submitted"
  | "screening"
  | "assigned"
  | "investigating"
  | "pending_decision"
  | "closed"
  | "rejected";

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface UserRead {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  unit_code: string | null;
  is_active: boolean;
}

export interface MeResponse {
  user: UserRead;
}

export interface PublicIntake {
  title: string;
  summary: string;
  county: string;
  category: string;
  complainant_name: string;
  complainant_contact: string;
  consent_given: boolean;
}

export interface CaseView {
  id: string;
  reference: string;
  title: string;
  summary: string | null;
  public_summary: string;
  status: CaseStatus;
  county: string;
  category: string;
  source: string;
  opened_at: string;
  last_activity_at: string;
  assignee_id: string | null;
}

export interface IntakeResult {
  case: CaseView;
  possible_duplicates: string[];
}

/** Public tracker milestone keys (backend/app/modules/journey/milestones.py). */
export type MilestoneKey = "received" | "in_progress" | "decision" | "closed";

export interface PublicJourney {
  reference: string;
  milestone: MilestoneKey;
  milestone_label: string;
  public_summary: string;
  county: string;
  updated_at: string;
}
