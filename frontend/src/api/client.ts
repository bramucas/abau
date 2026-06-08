const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "";

export interface DegreePreference {
  rank: number;
  degree: string;
}

export interface Constraint {
  type:
    | "force_modality"
    | "exclude_modality"
    | "require_subject"
    | "exclude_subject";
  value: string;
}

export interface SolveRequest {
  preferences: DegreePreference[];
  constraints: Constraint[];
}

export interface WeightEntry {
  degree: string;
  weight: number;
}

export interface SubjectEntry {
  course: "curso1" | "curso2";
  subject: string;
  weights: WeightEntry[];
  depends_on: string[];
}

export interface OpenPick {
  course: "curso1" | "curso2";
  subject: string;
  types: ("oblig" | "opcion" | "optativa")[];
}

export interface DegreeScore {
  degree: string;
  max_score: number;
}

export interface Plan {
  modality: string;
  subjects: SubjectEntry[];
  score: number | null;
  degree_scores: DegreeScore[];
  open_picks: OpenPick[];
}

export interface SolveResponse {
  plans: Plan[];
  mandatory_curso1: string[];
  mandatory_curso2: string[];
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    let errorMessage = text || `HTTP ${res.status}`;
    try {
      const errorData = JSON.parse(text);
      if (errorData.detail) {
        errorMessage = errorData.detail;
      }
    } catch {
      // Not JSON, use text as-is
    }
    throw new Error(errorMessage);
  }
  return res.json() as Promise<T>;
}

export const fetchDegrees = () => apiFetch<string[]>("/api/degrees/");

export const fetchModalities = () =>
  apiFetch<string[]>("/api/subjects/modalities");

export interface SubjectOption {
  subject: string;
  course: "curso1" | "curso2";
}

export const fetchSubjects = () =>
  apiFetch<Record<string, string[]>>("/api/subjects/").then((grouped) =>
    (Object.entries(grouped) as [SubjectOption["course"], string[]][])
      .flatMap(([course, subjects]) => subjects.map((subject) => ({ subject, course })))
      .sort((a, b) => a.subject.localeCompare(b.subject))
  );

export const postSolve = (req: SolveRequest) =>
  apiFetch<SolveResponse>("/api/solve/", {
    method: "POST",
    body: JSON.stringify(req),
  });

export interface OpenPicksRequest {
  preferences: DegreePreference[];
  modality: string;
  curso2_subjects: string[];
  curso1_fixed: string[];
}

export interface OpenPicksResponse {
  open_picks: OpenPick[];
}

export const postOpenPicks = (req: OpenPicksRequest) =>
  apiFetch<OpenPicksResponse>("/api/open-picks/", {
    method: "POST",
    body: JSON.stringify(req),
  });

export interface CautiousPicksRequest {
  constraints: Constraint[];
}

export interface Dependency {
  curso2_subject: string;
  curso1_subject: string;
}

export interface CautiousPicksResponse {
  mandatory_curso1: string[];
  mandatory_curso2: string[];
}

export const postCautiousPicks = (req: CautiousPicksRequest) =>
  apiFetch<CautiousPicksResponse>("/api/cautious-picks/", {
    method: "POST",
    body: JSON.stringify(req),
  });
