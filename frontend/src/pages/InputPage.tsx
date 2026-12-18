import { useEffect, useRef, useState } from "react";
import {
  Constraint,
  DegreePreference,
  fetchDegrees,
  fetchModalities,
  fetchSubjects,
  postSolve,
  SolveRequest,
  SolveResponse,
  SubjectOption,
} from "../api/client";
import ConstraintPanel from "../components/ConstraintPanel";
import DegreeRanker from "../components/DegreeRanker";
import DecayPanel, { DEFAULT_DECAY } from "../components/DecayPanel";

// Hidden research option: this many clicks on the title, each within the window of the previous one.
const SECRET_CLICKS = 5;
const SECRET_CLICK_WINDOW_MS = 600;

interface Props {
  selected: string[];
  onSelectedChange: (v: string[]) => void;
  constraints: Constraint[];
  onConstraintsChange: (v: Constraint[]) => void;
  /** null hides the decay panel and leaves the backend default. */
  decay: number | null;
  onDecayChange: (v: number | null) => void;
  onSolve: (request: SolveRequest, response: SolveResponse) => void;
}

export default function InputPage({
  selected,
  onSelectedChange,
  constraints,
  onConstraintsChange,
  decay,
  onDecayChange,
  onSolve,
}: Props) {
  const [degrees, setDegrees] = useState<string[]>([]);
  const [modalities, setModalities] = useState<string[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleClicks = useRef({ count: 0, last: 0 });

  const handleTitleClick = () => {
    const now = Date.now();
    const clicks = titleClicks.current;
    clicks.count = now - clicks.last <= SECRET_CLICK_WINDOW_MS ? clicks.count + 1 : 1;
    clicks.last = now;
    if (clicks.count < SECRET_CLICKS) return;
    clicks.count = 0;
    onDecayChange(decay === null ? DEFAULT_DECAY : null);
  };

  useEffect(() => {
    fetchDegrees().then(setDegrees).catch(console.error);
    fetchModalities().then(setModalities).catch(console.error);
    fetchSubjects().then(setSubjects).catch(console.error);
  }, []);

  const handleSubmit = async () => {
    if (selected.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const preferences: DegreePreference[] = selected.map((degree, i) => ({
        rank: i + 1,
        degree,
      }));
      const request: SolveRequest = { preferences, constraints, ...(decay !== null && { decay }) };
      const response = await postSolve(request);
      onSolve(request, response);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro descoñecido");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-indigo-900 tracking-tight mb-2 select-none" onClick={handleTitleClick}>
            Escolle o teu plan de bacharelato
          </h1>
          <p className="text-gray-500 text-sm">
            Optimiza a proba de acceso á universidade para acadar a carreira que desexas
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">
            Carreiras que me interesan
          </h2>
          <DegreeRanker
            degrees={degrees}
            selected={selected}
            onChange={onSelectedChange}
          />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <ConstraintPanel
            modalities={modalities}
            subjects={subjects}
            constraints={constraints}
            onChange={onConstraintsChange}
          />
        </div>

        {decay !== null && (
          <DecayPanel decay={decay} ranks={selected.length} onChange={onDecayChange} />
        )}

        {error && (
          <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
            {error}
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={selected.length === 0 || loading}
          className="w-full py-3 px-6 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors text-sm"
        >
          {loading ? "Calculando..." : "Calcular o meu plan →"}
        </button>
      </div>
    </div>
  );
}
