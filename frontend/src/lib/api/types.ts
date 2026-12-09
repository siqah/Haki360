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
  summary?: string | null;
  public_summary: string;
  status: CaseStatus;
  county: string;
  category: string;
  source: string;
  opened_at: string;
  last_activity_at: string;
  assignee_id?: string | null;
  internal_notes?: string | null;
  possible_duplicate_of_id?: string | null;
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

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface CaseFilters {
  search?: string;
  status?: string;
  county?: string;
  category?: string;
  assignee_id?: string;
}

export interface UserCreate {
  full_name: string;
  email: string;
  password: string;
  role_name: Role;
  unit_code?: string | null;
}

export interface StaffIntake extends PublicIntake {
  public_summary: string;
  respondent_name?: string | null;
  complainant_user_id?: string | null;
}

export interface EmailIntake {
  sender: string;
  subject: string;
  body: string;
  county: string;
  category: string;
  received_at?: string | null;
}

export interface PartyCreate {
  role: "complainant" | "respondent";
  full_name: string;
  contact: string;
  consent_given: boolean;
  is_anonymous: boolean;
  user_id?: string | null;
}

export interface Party extends PartyCreate {
  id: string;
  case_id: string;
}

export interface Evidence {
  id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  checksum_sha256: string;
  access_class: string;
  validation_status: string;
  created_at: string;
}

export interface TaskCreate {
  title: string;
  assignee_id?: string | null;
  due_at?: string | null;
}

export type TaskStatus = "open" | "blocked" | "done";

export interface TaskUpdate {
  status: TaskStatus;
  blocker_note: string;
  due_at?: string;
}

export interface Task extends TaskCreate {
  id: string;
  status: TaskStatus;
  blocker_note: string;
}

export interface DecisionCreate {
  decision_type: string;
  rationale: string;
  resulting_status: CaseStatus | null;
  approve: boolean;
}

export interface Decision extends Omit<DecisionCreate, "approve"> {
  id: string;
  status: "proposed" | "approved";
  created_at: string;
}

export interface Suggestion {
  id: string;
  case_id?: string;
  evidence_id: string;
  status: "pending" | "accepted" | "corrected" | "failed";
  model_name?: string;
  model_version: string;
  field: {
    field_name: string;
    value: string;
    confidence: number;
    citation: {
      chunk_id: string;
      start_offset: number;
      end_offset: number;
      quote: string;
    };
  };
  warnings?: string[];
  error?: string | null;
}

export interface RiskResult {
  score: number;
  reasons: { rule: string; weight: number; detail: string; fields: string[] }[];
  next_steps: string[];
}

export interface ScenarioInput {
  extra_cases: number;
  reassign_from_id: string | null;
  reassign_to_id: string | null;
  reassign_count: number;
}

export interface OfficerLoad {
  officer_id: string;
  name: string;
  open_cases: number;
}

export interface SimulationResult {
  baseline: OfficerLoad[];
  scenario: OfficerLoad[];
  note: string;
}

export interface NotificationCreate {
  template: "case_received" | "case_update";
  channel: "email" | "sms";
  recipient: string;
  context: { milestone: string };
}

export interface CaseNotification extends Omit<NotificationCreate, "context"> {
  id: string;
  body: string;
  status: string;
  provider_id: string;
}

export interface ProsecutionCreate {
  charge: string;
  court: string;
  file_number: string;
  prosecutor_id: string | null;
  filed_at: string | null;
  next_hearing_at: string | null;
  notes: string;
}

export type ProsecutionStatus = "prepared" | "filed" | "hearing" | "concluded" | "withdrawn";

export interface ProsecutionFile extends ProsecutionCreate {
  id: string;
  status: ProsecutionStatus;
  created_at: string;
  updated_at: string;
}

export interface ModuleStatus {
  module: string;
  ready: boolean;
  detail: string;
}

export interface CountyCount {
  county: string;
  status: CaseStatus;
  count: number;
}

export interface AuditEvent {
  id: number;
  event_id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  case_id?: string | null;
  previous_hash: string;
  event_hash: string;
  created_at: string;
}

export interface AuditVerification {
  valid: boolean;
  checked: number;
  broken_at: number | null;
}

export interface TriageCitation {
  source: string;
  score: number;
  excerpt: string;
}

export interface TriageResult {
  advisory_only: boolean;
  category: string;
  triage_level: string;
  recommended_action: string;
  confidence: number;
  explanation: string;
  reasons: string[];
  missing_information_flags: string[];
  evidence_citations: TriageCitation[];
  legal_citations: TriageCitation[];
}
