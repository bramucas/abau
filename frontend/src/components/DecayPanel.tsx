/** Research-only control for the rank decay of the objective. Hidden behind clicks on the title. */

export const DEFAULT_DECAY = 0.9;

const MIN_DECAY = 0.05;
const MIN_PREVIEW_RANKS = 5;

/** Mirrors the backend: round(100 * decay ** (rank - 1)), with Python's round-half-to-even. */
function rankToImportance(rank: number, decay: number): number {
  const value = 100 * decay ** (rank - 1);
  const floor = Math.floor(value);
  const diff = value - floor;
  if (Math.abs(diff - 0.5) < 1e-9) return floor % 2 === 0 ? floor : floor + 1;
  return Math.round(value);
}

interface Props {
  decay: number;
  /** Number of degrees currently ranked; the preview shows at least MIN_PREVIEW_RANKS. */
  ranks: number;
  onChange: (decay: number) => void;
}

export default function DecayPanel({ decay, ranks, onChange }: Props) {
  const previewRanks = Math.max(ranks, MIN_PREVIEW_RANKS);

  return (
    <div className="bg-amber-50 rounded-2xl border border-amber-200 p-6 mb-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-amber-800 uppercase tracking-wide">
          Decaemento da importancia
        </h2>
        <button
          className="text-xs text-amber-700 hover:text-amber-900 underline disabled:opacity-40 disabled:no-underline"
          onClick={() => onChange(DEFAULT_DECAY)}
          disabled={decay === DEFAULT_DECAY}
        >
          Restablecer ({DEFAULT_DECAY})
        </button>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <input
          type="range"
          min={MIN_DECAY}
          max={1}
          step={0.01}
          value={decay}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 accent-amber-600"
          aria-label="Decaemento"
        />
        <span className="w-12 text-right font-mono text-sm text-amber-900">{decay.toFixed(2)}</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: previewRanks }, (_, i) => (
          <span
            key={i}
            className={`text-xs px-2 py-1 rounded-lg font-mono ${
              i < ranks ? "bg-amber-200 text-amber-900" : "bg-amber-100 text-amber-600"
            }`}
            title={`Importancia da carreira na posición ${i + 1}`}
          >
            {i + 1}: {rankToImportance(i + 1, decay)}
          </span>
        ))}
      </div>
    </div>
  );
}
