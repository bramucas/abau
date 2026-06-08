import { SubjectCardBase } from "./SubjectCardBase";

// Curso2 Subject Card - for second course subjects with border color and weights
interface Curso2SubjectCardProps {
  subject: string;
  types?: string[];
  isUserRequired?: boolean;
  isMandatory?: boolean; // Mandatory from cautious reasoning
  borderColor?: string;
  weights?: Array<{ degree: string; weight: number }>;
  degreeColorMap?: Record<string, { bg: string; bgStrong: string; text: string }>;
  mark?: number;
  onMarkChange?: (mark: number) => void;
  isHighlighted?: boolean;
}

export function Curso2SubjectCard({
  subject,
  types = [],
  isUserRequired = false,
  isMandatory = false,
  borderColor,
  weights = [],
  degreeColorMap = {},
  mark = 10,
  onMarkChange,
  isHighlighted = false,
}: Curso2SubjectCardProps) {
  return (
    <SubjectCardBase
      subject={subject}
      types={types}
      isUserRequired={isUserRequired}
      isMandatory={isMandatory}
      containerStyle={{
        ...(borderColor && { borderLeftColor: borderColor, borderLeftWidth: "6px" }),
        ...(isHighlighted && { 
          boxShadow: "0 0 0 2px rgba(33, 22, 247, 0.5)", 
          transform: "scale(1.03)",
          backgroundColor: "#f0f4ff"
        }),
      }}
      bottomContent={
        <>
          {weights.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {weights.map((w) => {
                const dc = degreeColorMap[w.degree];
                const isDouble = w.weight === 2;
                return (
                  <span
                    key={w.degree}
                    className="text-[10px] lg:text-xs px-1.5 py-0.5 rounded font-semibold whitespace-nowrap"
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
          {onMarkChange && (
            <div className="flex items-center gap-2 mt-2">
              <label htmlFor={`mark-${subject}`} className="text-xs font-semibold text-gray-600">
                Nota esperada:
              </label>
              <input
                id={`mark-${subject}`}
                type="number"
                min="0"
                max="10"
                step="0.5"
                value={mark}
                onChange={(e) => onMarkChange(Number(e.target.value))}
                className="w-16 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          )}
        </>
      }
    />
  );
}
