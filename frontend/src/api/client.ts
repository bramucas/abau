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
  /** Importance kept from one preference rank to the next. The backend uses 0.9 when absent. */
  decay?: number;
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
  /** The 2nd-year subjects of the plan. */
  subjects: SubjectEntry[];
  score: number | null;
  degree_scores: DegreeScore[];
  /** 1st-year subjects every valid completion of this plan includes (cautious). */
  mandatory_curso1: string[];
  /** What each subject can be taken as, and the options for empty 1st-year slots (brave). */
  open_picks: OpenPick[];
}

export interface SolveResponse {
  plans: Plan[];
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

/** The plan as the student currently has it, plus the constraints of the original request. */
export interface OpenPicksRequest {
  modality: string;
  curso2_subjects: string[];
  /** Every 1st-year subject already in the plan, mandatory or chosen. */
  curso1_fixed: string[];
  constraints: Constraint[];
}

export interface OpenPicksResponse {
  open_picks: OpenPick[];
}

export const postOpenPicks = (req: OpenPicksRequest) =>
  apiFetch<OpenPicksResponse>("/api/open-picks/", {
    method: "POST",
    body: JSON.stringify(req),
  });
