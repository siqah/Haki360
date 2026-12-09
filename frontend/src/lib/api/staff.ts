import type { RequestOptions } from "./client";
import type {
  AuditEvent, AuditVerification, CaseFilters, CaseNotification, CaseStatus, CaseView,
  CountyCount, Decision, DecisionCreate, EmailIntake, Evidence, IntakeResult, ModuleStatus,
  NotificationCreate, Page, Party, PartyCreate, ProsecutionCreate, ProsecutionFile,
  ProsecutionStatus, RiskResult, ScenarioInput, SimulationResult, StaffIntake, Suggestion,
  Task, TaskCreate, TaskUpdate, UserCreate, UserRead,
} from "./types";

export type StaffRequest = <T>(path: string, options?: Omit<RequestOptions, "token">) => Promise<T>;

function casePath(id: string) {
  return `/cases/${encodeURIComponent(id)}`;
}

export function staffEndpoints(request: StaffRequest) {
  function post<T>(path: string, body?: unknown) {
    return request<T>(path, { method: "POST", body });
  }

  function patch<T>(path: string, body: unknown) {
    return request<T>(path, { method: "PATCH", body });
  }

  const listUsers = (page: number, pageSize = 20) =>
    request<Page<UserRead>>(`/users?page=${page}&page_size=${pageSize}`);

  return {
    listUsers,
    async directory() {
      const first = await listUsers(1, 100);
      const users = [...first.items];
      for (let page = 2; page <= Math.ceil(first.total / first.page_size); page++) {
        users.push(...(await listUsers(page, first.page_size)).items);
      }
      return users;
    },
    createUser: (data: UserCreate) => post<UserRead>("/users", data),
    staffIntake: (data: StaffIntake) => post<IntakeResult>("/intake/staff", data),
    emailIntake: (data: EmailIntake) => post<IntakeResult>("/intake/email", data),
    listCases(page: number, filters: CaseFilters) {
      const query = new URLSearchParams({ page: String(page), page_size: "20" });
      for (const [name, value] of Object.entries(filters)) {
        if (value) query.set(name, value);
      }
      return request<Page<CaseView>>(`/cases?${query}`);
    },
    getCase: (id: string) => request<CaseView>(casePath(id)),
    transition: (id: string, status: CaseStatus, note: string) =>
      post<CaseView>(`${casePath(id)}/transition`, { status, note }),
    assign: (id: string, assignee_id: string) =>
      post<CaseView>(`${casePath(id)}/assign`, { assignee_id }),
    parties: (id: string) => request<Party[]>(`${casePath(id)}/parties`),
    addParty: (id: string, data: PartyCreate) => post<Party>(`${casePath(id)}/parties`, data),
    evidence: (id: string) => request<Evidence[]>(`${casePath(id)}/evidence`),
    uploadEvidence(id: string, files: FormData) {
      return post<Evidence>(`${casePath(id)}/evidence`, files);
    },
    tasks: (id: string) => request<Task[]>(`${casePath(id)}/tasks`),
    createTask: (id: string, data: TaskCreate) => post<Task>(`${casePath(id)}/tasks`, data),
    updateTask: (id: string, data: TaskUpdate) =>
      patch<Task>(`/tasks/${encodeURIComponent(id)}`, data),
    recordDecision: (id: string, data: DecisionCreate) =>
      post<Decision>(`${casePath(id)}/decisions`, data),
    risk: (id: string) => request<RiskResult>(`/pulse${casePath(id)}`),
    extract: (id: string, evidenceId: string) =>
      post<Suggestion[]>(`${casePath(id)}/evidence/${encodeURIComponent(evidenceId)}/extract`),
    suggestions: (id: string) => request<Suggestion[]>(`${casePath(id)}/suggestions`),
    review: (id: string, data: { action: "accept" } | { action: "correct"; value: string } | { action: "reject"; reason?: string }) =>
      post<Suggestion>(`/suggestions/${encodeURIComponent(id)}/review`, data),
    simulate: (data: ScenarioInput) => post<SimulationResult>("/simulator/run", data),
    auditEvents: () => request<AuditEvent[]>("/audit/events?limit=200"),
    verifyAudit: () => request<AuditVerification>("/audit/verify"),
    notifications: (id: string) => request<CaseNotification[]>(`${casePath(id)}/notifications`),
    notify: (id: string, data: NotificationCreate) =>
      post<CaseNotification>(`${casePath(id)}/notifications`, data),
    countyCounts: () => request<CountyCount[]>("/reports/counties"),
    moduleStatus: (name: "bhadr" | "prosecution") => request<ModuleStatus>(`/${name}/status`),
    prosecution: (id: string) => request<ProsecutionFile[]>(`${casePath(id)}/prosecution`),
    createProsecution: (id: string, data: ProsecutionCreate) =>
      post<ProsecutionFile>(`${casePath(id)}/prosecution`, data),
    updateProsecution: (id: string, data: Partial<ProsecutionCreate & { status: ProsecutionStatus }>) =>
      patch<ProsecutionFile>(`/prosecution/${encodeURIComponent(id)}`, data),
    analyzeTriage: (submission_stream: string) =>
      post<TriageResult>("/triage/analyze", { submission_stream }),
  };
}
