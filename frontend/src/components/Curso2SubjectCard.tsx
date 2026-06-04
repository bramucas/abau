import { SubjectCardBase } from "./SubjectCardBase";

// Curso2 Subject Card - for second course subjects with border color and weights
interface Curso2SubjectCardProps {
  subject: string;
  types?: string[];
  isUserRequired?: boolean;
  borderColor?: string;
  weights?: Array<{ degree: string; weight: number }>;
  degreeColorMap?: Record<string, { bg: string; bgStrong: string; text: string }>;
}

export function Curso2SubjectCard({
  subject,
  types = [],
  isUserRequired = false,
  borderColor,
  weights = [],
  degreeColorMap = {},
}: Curso2SubjectCardProps) {
  return (
    <SubjectCardBase
      subject={subject}
      types={types}
      isUserRequired={isUserRequired}
      containerStyle={borderColor ? { borderLeftColor: borderColor, borderLeftWidth: "6px" } : undefined}
      bottomContent={
        weights.length > 0 && (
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
        )
      }
    />
  );
}
