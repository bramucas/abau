import { X, Pin, User } from "lucide-react";

function TypeBadge({ type }: { type: string }) {
  const TYPE_LABEL: Record<string, string> = {
    oblig: "Obligatoria",
    opcion: "Opción",
    optativa: "Optativa",
  };

  const TYPE_CLASS: Record<string, string> = {
    oblig: "bg-rose-100 text-rose-700",
    opcion: "bg-sky-100 text-sky-700",
    optativa: "bg-emerald-100 text-emerald-700",
  };

  return (
    <span className={`text-xs px-1.5 py-0.5 rounded font-semibold ${TYPE_CLASS[type] ?? "bg-gray-100 text-gray-600"}`}>
      {TYPE_LABEL[type] ?? type}
    </span>
  );
}

interface SubjectCardProps {
  subject: string;
  selected?: boolean;
  dependencies?: Array<{ subject: string; color: string }>;
  isUserRequired?: boolean;
  types?: string[];
  weights?: Array<{ degree: string; weight: number }>;
  degreeColorMap?: Record<string, { bg: string; bgStrong: string; text: string }>;
  onSelect?: () => void;
  onClear?: () => void;
  borderColor?: string;
}

export function SubjectCard({
  subject,
  selected = false,
  dependencies = [],
  isUserRequired = false,
  types = [],
  weights = [],
  degreeColorMap = {},
  onSelect,
  onClear,
  borderColor,
}: SubjectCardProps) {
  const isPinned = dependencies.length > 0;
  
  // Pinned card or static card (curso2)
  if (isPinned || borderColor || isUserRequired) {
    return (
      <div
        className="rounded-xl px-3 py-2 flex flex-col gap-1 bg-gray-100 border border-gray-200"
        style={borderColor ? { borderLeftColor: borderColor, borderLeftWidth: "6px" } : undefined}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs lg:text-sm font-semibold text-gray-800">{subject}</span>
          <span className="flex gap-0.5 shrink-0">
            {isUserRequired && (
              <span
                className="inline-flex items-center justify-center w-5 h-5 rounded-full"
                style={{ background: "rgba(99,102,241,0.1)", boxShadow: "0 0 0 1.5px rgba(99,102,241,0.3)" }}
                title="Requirida polo estudante"
              >
                <User size={13} strokeWidth={2.5} style={{ color: "#6366f1" }} />
              </span>
            )}
            {dependencies.map((dep, idx) => (
              <span
                key={idx}
                className="inline-flex items-center justify-center w-5 h-5 rounded-full"
                style={{ background: "rgba(255,255,255,0.22)", boxShadow: `0 0 0 1.5px ${dep.color}33` }}
                title={`Dependencia de ${dep.subject}`}
              >
                <Pin size={13} fill="currentColor" style={{ color: dep.color }} />
              </span>
            ))}
          </span>
        </div>
        {types.length > 0 && (
          <div className="flex gap-1 flex-wrap">
            {types.map((t) => <TypeBadge key={t} type={t} />)}
          </div>
        )}
        {weights.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {weights.map((w) => {
              const dc = degreeColorMap[w.degree];
              const isDouble = w.weight === 2;
              return (
                <span
                  key={w.degree}
                  className="text-[10px] lg:text-xs px-1.5 py-0.5 rounded font-semibold capitalize whitespace-nowrap"
                  style={{
                    background: isDouble ? (dc?.bgStrong ?? "#e5e7eb") : (dc?.bg ?? "#f3f4f6"),
                    color: dc?.text ?? "#374151",
                    boxShadow: isDouble ? `inset 0 0 0 1.5px ${dc?.text ?? "#374151"}44` : undefined,
                  }}
                >
                  {w.degree} ×{w.weight}
                </span>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Selectable card
  return (
    <div
      className={`rounded-xl px-3 py-2 flex flex-col gap-1 transition-colors ${
        selected
          ? "bg-gray-100 border border-gray-200"
          : "bg-white border-2 border-dashed border-gray-300 hover:border-indigo-300 cursor-pointer"
      }`}
      onClick={!selected ? onSelect : undefined}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs lg:text-sm font-semibold text-gray-800">{subject}</span>
        {selected && onClear && (
          <button
            className="p-0.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition-colors shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              onClear();
            }}
          >
            <X size={14} strokeWidth={2.5} />
          </button>
        )}
      </div>
      {types.length > 0 && (
        <div className="flex gap-1 flex-wrap">
          {types.map((t) => <TypeBadge key={t} type={t} />)}
        </div>
      )}
    </div>
  );
}
