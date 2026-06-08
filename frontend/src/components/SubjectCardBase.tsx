import { User, Lock } from "lucide-react";
import { ReactNode } from "react";

// Shared TypeBadge component
export function TypeBadge({ type }: { type: string }) {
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

// Base component with shared visual structure
interface SubjectCardBaseProps {
  subject: string;
  types?: string[];
  isUserRequired?: boolean;
  isMandatory?: boolean; // From cautious reasoning
  topRightBadges?: ReactNode;
  bottomContent?: ReactNode;
  containerClassName?: string;
  containerStyle?: React.CSSProperties;
}

export function SubjectCardBase({
  subject,
  types = [],
  isUserRequired = false,
  isMandatory = false,
  topRightBadges,
  bottomContent,
  containerClassName = "rounded-xl px-3 py-2 flex flex-col gap-1 bg-gray-100 border border-gray-200",
  containerStyle,
}: SubjectCardBaseProps) {
  return (
    <div className={`${containerClassName} transition-all duration-200`} style={containerStyle}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs lg:text-sm font-semibold text-gray-800 flex-1 min-w-0">{subject}</span>
        <span className="flex gap-0.5 shrink-0 items-start">
          {/* User-required takes precedence over mandatory (since user-required implies mandatory) */}
          {isUserRequired ? (
            <span
              className="inline-flex items-center justify-center w-5 h-5 rounded-full"
              style={{ background: "rgba(99,102,241,0.1)", boxShadow: "0 0 0 1.5px rgba(99,102,241,0.3)" }}
              title="Requirida polo estudante"
            >
              <User size={13} strokeWidth={2.5} style={{ color: "#6366f1" }} />
            </span>
          ) : isMandatory ? (
            <span
              className="inline-flex items-center justify-center w-5 h-5 rounded-full"
              style={{ background: "rgba(156,163,175,0.1)", boxShadow: "0 0 0 1.5px rgba(156,163,175,0.3)" }}
              title="Materia obrigatoria (razoamento cauteloso)"
            >
              <Lock size={13} style={{ color: "#6b7280" }} />
            </span>
          ) : null}
          {topRightBadges}
        </span>
      </div>
      {types.length > 0 && (
        <div className="flex gap-1 flex-wrap">
          {types.map((t) => <TypeBadge key={t} type={t} />)}
        </div>
      )}
      {bottomContent}
    </div>
  );
}
