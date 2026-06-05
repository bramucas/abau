import { X, Pin, Lock } from "lucide-react";
import { SubjectCardBase, TypeBadge } from "./SubjectCardBase";

// Curso1 Subject Card - for first course subjects with pins and selection
interface Curso1SubjectCardProps {
  subject: string;
  types?: string[];
  isUserRequired?: boolean;
  isMandatory?: boolean; // Mandatory from cautious reasoning (not a dependency)
  dependencies?: Array<{ subject: string; color: string }>;
  selected?: boolean;
  onSelect?: () => void;
  onClear?: () => void;
}

export function Curso1SubjectCard({
  subject,
  types = [],
  isUserRequired = false,
  isMandatory = false,
  dependencies = [],
  selected = false,
  onSelect,
  onClear,
}: Curso1SubjectCardProps) {
  const isPinned = dependencies.length > 0;

  // Pinned, mandatory, or user-required card (fixed, cannot be removed)
  if (isPinned || isUserRequired || isMandatory) {
    return (
      <SubjectCardBase
        subject={subject}
        types={types}
        isUserRequired={isUserRequired}
        topRightBadges={
          <>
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
            {isMandatory && !isPinned && (
              <span
                className="inline-flex items-center justify-center w-5 h-5 rounded-full"
                style={{ background: "rgba(156,163,175,0.1)", boxShadow: "0 0 0 1.5px rgba(156,163,175,0.3)" }}
                title="Materia obrigatoria (razoamento cauteloso)"
              >
                <Lock size={13} style={{ color: "#6b7280" }} />
              </span>
            )}
          </>
        }
      />
    );
  }

  // Selected card (can be removed with X button)
  if (selected) {
    return (
      <SubjectCardBase
        subject={subject}
        types={types}
        isUserRequired={isUserRequired}
        topRightBadges={
          onClear && (
            <button
              className="p-0.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition-colors shrink-0"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
            >
              <X size={14} strokeWidth={2.5} />
            </button>
          )
        }
      />
    );
  }

  // Selectable card (empty slot)
  return (
    <div
      className="rounded-xl px-3 py-2 flex flex-col gap-1 transition-colors bg-white border-2 border-dashed border-gray-300 hover:border-indigo-300 cursor-pointer"
      onClick={onSelect}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs lg:text-sm font-semibold text-gray-800 flex-1 min-w-0">{subject}</span>
      </div>
      {types.length > 0 && (
        <div className="flex gap-1 flex-wrap">
          {types.map((t) => <TypeBadge key={t} type={t} />)}
        </div>
      )}
    </div>
  );
}
