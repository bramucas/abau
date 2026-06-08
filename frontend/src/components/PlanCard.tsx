import { Fragment, useEffect, useRef, useState } from "react";
import { User } from "lucide-react";
import { OpenPick, Plan, SolveRequest, postOpenPicks } from "../api/client";
import { SelectModal } from "./SelectModal";
import { Curso1SubjectCard } from "./Curso1SubjectCard";
import { Curso2SubjectCard } from "./Curso2SubjectCard";
import { AddSubjectButton } from "./AddSubjectButton";

// Pastel colors for degree badges — bg/bgStrong/text
const DEGREE_COLORS = [
  { bg: "#e0f2fe", bgStrong: "#bae6fd", text: "#0369a1" }, // sky
  { bg: "#ffe4e6", bgStrong: "#fecdd3", text: "#be185d" }, // rose
  { bg: "#ffedd5", bgStrong: "#fed7aa", text: "#c2410c" }, // orange
  { bg: "#ccfbf1", bgStrong: "#99f6e4", text: "#0f766e" }, // teal
  { bg: "#f7fee7", bgStrong: "#ecfccb", text: "#4d7c0f" }, // lime
];

// bg: Tailwind *-300 (card background)  pin: Tailwind *-700 (icon, high contrast)
const SUBJECT_COLORS = [
  { bg: "#fca5a5", pin: "#b91c1c" }, // red
  { bg: "#fcd34d", pin: "#b45309" }, // amber
  { bg: "#86efac", pin: "#15803d" }, // green
  { bg: "#5eead4", pin: "#0f766e" }, // teal
  { bg: "#7dd3fc", pin: "#0369a1" }, // sky
  { bg: "#c4b5fd", pin: "#6d28d9" }, // violet
  { bg: "#f9a8d4", pin: "#be185d" }, // pink
];

const TYPE_LABEL: Record<string, string> = {
  oblig: "Obligatoria",
  opcion: "Opción",
  optativa: "Optativa",
};

const TYPE_CLASS: Record<string, string> = {
  oblig:    "bg-rose-100 text-rose-700",
  opcion:   "bg-sky-100 text-sky-700",
  optativa: "bg-emerald-100 text-emerald-700",
};

function TypeBadge({ type }: { type: string }) {
  return (
    <span className={`text-xs px-1.5 py-0.5 rounded font-semibold ${TYPE_CLASS[type] ?? "bg-gray-100 text-gray-600"}`}>
      {TYPE_LABEL[type] ?? type}
    </span>
  );
}


export default function PlanCard({ 
  modality, 
  subjects, 
  degree_scores, 
  open_picks, 
  request,
  mandatory_curso1,
  mandatory_curso2
}: Plan & { 
  request: SolveRequest;
  mandatory_curso1: string[];
  mandatory_curso2: string[];
}) {
  const [openSlot, setOpenSlot] = useState<number | null>(null);
  const [localOpenPicks, setLocalOpenPicks] = useState<OpenPick[]>(open_picks);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSlotIndex, setModalSlotIndex] = useState<number | null>(null);
  const [hoveredDegree, setHoveredDegree] = useState<string | null>(null);
  
  // Build initial curso1 subjects from dependencies and mandatory
  const initialCurso1 = () => {
    const curso1Set = new Set<string>();
    
    // Add dependencies from curso2 subjects
    subjects.forEach(s => {
      if (s.course === "curso2") {
        s.depends_on.forEach(dep => curso1Set.add(dep));
      }
    });
    
    // Add mandatory curso1 subjects
    mandatory_curso1.forEach(subj => curso1Set.add(subj));
    
    // Convert to array and pad to 4 slots
    const curso1Array = Array.from(curso1Set);
    while (curso1Array.length < 4) {
      curso1Array.push("");
    }
    return curso1Array.slice(0, 4);
  };
  
  // Single source of truth for curso1 subjects (4 slots)
  const [curso1Subjects, setCurso1Subjects] = useState<string[]>(initialCurso1);
  
  // Initialize all curso2 subjects with mark 10
  const [subjectMarks, setSubjectMarks] = useState<Record<string, number>>(() => {
    const initialMarks: Record<string, number> = {};
    subjects.filter((s) => s.course === "curso2").forEach((s) => {
      initialMarks[s.subject] = 10;
    });
    return initialMarks;
  });
  
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (openSlot === null) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenSlot(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [openSlot]);
  
  const byCourse = (course: "curso1" | "curso2") =>
    subjects.filter((s) => s.course === course);

  // Combine mandatory subjects from cautious reasoning
  const mandatorySubjects = new Set([...mandatory_curso1, ...mandatory_curso2]);

  // Extract user-required subjects from constraints
  const userRequiredSubjects = new Set(
    request.constraints
      .filter((c) => c.type === "require_subject")
      .map((c) => c.value)
  );

  // Get curso1 subjects that are user-required
  const userRequiredCurso1 = Array.from(userRequiredSubjects).filter(
    (subject) => curso1Subjects.includes(subject)
  );

  // Check if user forced this modality
  const isModalityForced = request.constraints.some(
    (c) => c.type === "force_modality" && c.value === modality
  );

  // Assign a color to every curso2 subject
  const s2ColorMap: Record<string, { bg: string; pin: string }> = {};
  subjects
    .filter((s) => s.course === "curso2")
    .forEach((s, i) => { s2ColorMap[s.subject] = SUBJECT_COLORS[i % SUBJECT_COLORS.length]; });

  // Lookup: subject → types from open_picks
  const openPicksBySubject: Record<string, string[]> = Object.fromEntries(
    localOpenPicks.map((p) => [p.subject, p.types])
  );

  // Reverse: curso1 subject → array of { subject, color } for all curso2 subjects that depend on it
  // Built from subjects.depends_on
  const s1PinsMap: Record<string, Array<{ subject: string; color: string }>> = {};
  for (const s of subjects) {
    if (s.course === "curso2" && s.subject) {
      const colorInfo = s2ColorMap[s.subject];
      if (colorInfo) {
        for (const dep of s.depends_on) {
          (s1PinsMap[dep] ??= []).push({ 
            subject: s.subject, 
            color: colorInfo.pin 
          });
        }
      }
    }
  }

  // Degree color map: assigned in preferences order
  const degreeColorMap: Record<string, typeof DEGREE_COLORS[0]> = {};
  request.preferences.forEach((p, i) => {
    degreeColorMap[p.degree] = DEGREE_COLORS[i % DEGREE_COLORS.length];
  });

  // All pinned (dependency) subject names
  const pinnedSubjects = new Set(Object.keys(s1PinsMap));

  const openModal = (slotIndex: number) => {
    setModalSlotIndex(slotIndex);
    setModalOpen(true);
  };

  const handleSelectSubject = (index: number, subject: string) => {
    const newCurso1 = [...curso1Subjects];
    newCurso1[index] = subject;
    setCurso1Subjects(newCurso1);
    refreshOpenPicks(newCurso1);
  };

  const handleClearSubject = (index: number) => {
    const newCurso1 = [...curso1Subjects];
    newCurso1[index] = "";
    setCurso1Subjects(newCurso1);
    refreshOpenPicks(newCurso1);
  };

  const refreshOpenPicks = async (newCurso1Subjects: string[]) => {
    const curso2_subjects = subjects.filter((s) => s.course === "curso2").map((s) => s.subject);
    const curso1_fixed = [
      ...Array.from(pinnedSubjects),
      ...newCurso1Subjects.filter(Boolean),
    ];
    try {
      const res = await postOpenPicks({ preferences: request.preferences, modality, curso2_subjects, curso1_fixed });
      setLocalOpenPicks(res.open_picks);
    } catch {
      // keep previous open_picks on error
    }
  };

  const handleMarkChange = (subject: string, mark: number) => {
    setSubjectMarks({ ...subjectMarks, [subject]: mark });
  };

  const calculateSimulatedScores = () => {
    return degree_scores.map((ds) => {
      // Get all curso2 subjects and their weighted scores for this degree
      const curso2Subjects = subjects.filter((s) => s.course === "curso2");
      const subjectScores = curso2Subjects
        .map((s) => {
          const weight = s.weights.find((w) => w.degree === ds.degree)?.weight ?? 0;
          const rawMark = subjectMarks[s.subject] ?? 10;
          // Marks < 5 count as 0
          const mark = rawMark < 5 ? 0 : rawMark;
          return {
            subject: s.subject,
            score: mark * weight,
            weight,
            mark,
          };
        })
        .sort((a, b) => b.score - a.score); // Sort descending to get top 2

      // Take the best 2 weighted scores
      const top2 = subjectScores.slice(0, 2);
      const top2Sum = top2.reduce((sum, s) => sum + s.score, 0);
      
      // Simulated score = 10 (base) + top2Sum
      const simulatedScore = 10 + top2Sum;

      return {
        degree: ds.degree,
        max_score: ds.max_score,
        simulated_score: simulatedScore,
        contributing_subjects: top2.filter((s) => s.score > 0),
      };
    });
  };

  const simulatedScores = calculateSimulatedScores();

  // Get subjects contributing to the hovered degree
  const contributingSubjects = hoveredDegree
    ? new Set(
        simulatedScores
          .find((ss) => ss.degree === hoveredDegree)
          ?.contributing_subjects.map((s) => s.subject) ?? []
      )
    : new Set<string>();

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="mb-5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-0.5">Modalidade</p>
        <div className="flex items-center gap-2 mb-3">
          <p className="text-xl font-bold text-indigo-900 capitalize">{modality}</p>
          {isModalityForced && (
            <span
              className="inline-flex items-center justify-center w-6 h-6 rounded-full"
              style={{ background: "rgba(99,102,241,0.1)", boxShadow: "0 0 0 1.5px rgba(99,102,241,0.3)" }}
              title="Modalidade requirida polo estudante"
            >
              <User size={14} strokeWidth={2.5} style={{ color: "#6366f1" }} />
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {simulatedScores.map((ss) => {
            const dc = degreeColorMap[ss.degree];
            const tooltipText = ss.contributing_subjects.length > 0
              ? `Materias que contribúen:\n${ss.contributing_subjects
                  .map((s) => `${s.subject}: ${s.mark} × ${s.weight} = ${s.score.toFixed(2)}`)
                  .join('\n')}`
              : 'Sen materias que contribúan';
            const isActive = hoveredDegree === ss.degree;
            return (
              <span
                key={ss.degree}
                className="text-xs px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
                style={{ 
                  background: dc?.bg ?? "#f3f4f6", 
                  color: dc?.text ?? "#374151",
                  ...(isActive && { outline: "2px solid rgba(79, 70, 229, 0.5)", outlineOffset: "1px" })
                }}
                title={tooltipText}
                onMouseEnter={() => setHoveredDegree(ss.degree)}
                onMouseLeave={() => setHoveredDegree(null)}
                onClick={() => setHoveredDegree(isActive ? null : ss.degree)}
              >
                {ss.degree}
                <span className="font-bold opacity-60">
                  {ss.simulated_score.toFixed(2)}/14
                </span>
              </span>
            );
          })}
        </div>
      </div>

      <div ref={containerRef} className="space-y-6">
        {/* Desktop: 2-column grid */}
        <div className="hidden lg:grid lg:grid-cols-2 gap-x-4 gap-y-2">
          {/* column headers */}
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            1º Bacharelato
          </h4>
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            2º Bacharelato
          </h4>

          {/* paired rows — one card per course per row */}
          {curso1Subjects.map((subject, i) => {
            const s2 = byCourse("curso2")[i];
            const isEmpty1 = !subject;
            const dependencies = !isEmpty1 ? s1PinsMap[subject] ?? [] : [];
            const isPinned = dependencies.length > 0;
            const isUserRequiredCurso1 = !isEmpty1 && userRequiredCurso1.includes(subject);
            // Mandatory from cautious reasoning (not a dependency, not user-required)
            const isMandatory = !isEmpty1 && mandatory_curso1.includes(subject) && !isPinned && !isUserRequiredCurso1;
            const s2Color = s2ColorMap[s2.subject];
            const nonZeroWeights = s2.weights.filter((w) => w.weight > 0);

            return (
              <Fragment key={i}>
                {isEmpty1 ? (
                  <AddSubjectButton onClick={() => openModal(i)} />
                ) : (
                  <Curso1SubjectCard
                    subject={subject}
                    dependencies={dependencies}
                    isUserRequired={isUserRequiredCurso1}
                    isMandatory={isMandatory}
                    types={openPicksBySubject[subject] ?? []}
                    selected={!isPinned && !isUserRequiredCurso1 && !isMandatory}  // User-selected subjects
                    onSelect={() => !isPinned && !isUserRequiredCurso1 && !isMandatory && setOpenSlot(openSlot === i ? null : i)}
                    onClear={!isPinned && !isUserRequiredCurso1 && !isMandatory ? () => handleClearSubject(i) : undefined}
                  />
                )}
                <Curso2SubjectCard
                  subject={s2.subject}
                  isUserRequired={userRequiredSubjects.has(s2.subject)}
                  isMandatory={mandatorySubjects.has(s2.subject)}
                  types={openPicksBySubject[s2.subject] ?? []}
                  weights={nonZeroWeights}
                  degreeColorMap={degreeColorMap}
                  borderColor={s2Color?.pin}
                  mark={subjectMarks[s2.subject] ?? 10}
                  onMarkChange={(mark) => handleMarkChange(s2.subject, mark)}
                  isHighlighted={contributingSubjects.has(s2.subject)}
                />
              </Fragment>
            );
          })}
        </div>

        {/* Mobile & Tablet portrait: vertical layout */}
        <div className="lg:hidden space-y-4">
          <div>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              1º Bacharelato
            </h4>
            <div className="space-y-2">
              {curso1Subjects.map((subject, i) => {
                const isEmpty1 = !subject;
                const dependencies = !isEmpty1 ? s1PinsMap[subject] ?? [] : [];
                const isPinned = dependencies.length > 0;
                const isUserRequiredCurso1 = !isEmpty1 && userRequiredCurso1.includes(subject);
                // Mandatory from cautious reasoning (not a dependency, not user-required)
                const isMandatory = !isEmpty1 && mandatory_curso1.includes(subject) && !isPinned && !isUserRequiredCurso1;

                return (
                  <div key={i}>
                    {isEmpty1 ? (
                      <AddSubjectButton onClick={() => openModal(i)} />
                    ) : (
                      <Curso1SubjectCard
                        subject={subject}
                        dependencies={dependencies}
                        isUserRequired={isUserRequiredCurso1}
                        isMandatory={isMandatory}
                        types={openPicksBySubject[subject] ?? []}
                        selected={!isPinned && !isUserRequiredCurso1 && !isMandatory}
                        onClear={!isPinned && !isUserRequiredCurso1 && !isMandatory ? () => handleClearSubject(i) : undefined}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              2º Bacharelato
            </h4>
            <div className="space-y-2">
              {byCourse("curso2").map((s2, i) => {
                const s2Color = s2ColorMap[s2.subject];
                const nonZeroWeights = s2.weights.filter((w) => w.weight > 0);

                return (
                  <Curso2SubjectCard
                    key={i}
                    subject={s2.subject}
                    isUserRequired={userRequiredSubjects.has(s2.subject)}
                    isMandatory={mandatorySubjects.has(s2.subject)}
                    types={openPicksBySubject[s2.subject] ?? []}
                    weights={nonZeroWeights}
                    degreeColorMap={degreeColorMap}
                    borderColor={s2Color?.pin}
                    mark={subjectMarks[s2.subject] ?? 10}
                    onMarkChange={(mark) => handleMarkChange(s2.subject, mark)}
                    isHighlighted={contributingSubjects.has(s2.subject)}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Mobile modal for open picks selection */}
        {modalSlotIndex !== null && (
          <SelectModal
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
            onSelect={(subject) => {
              handleSelectSubject(modalSlotIndex, subject);
              setModalOpen(false);
            }}
            options={localOpenPicks
              .filter((pick) => {
                if (pick.course !== "curso1") return false;
                if (pinnedSubjects.has(pick.subject)) return false;
                // Exclude subjects already selected in other slots
                const otherSlots = curso1Subjects.filter((_, idx) => idx !== modalSlotIndex);
                return !otherSlots.includes(pick.subject);
              })
              .map((pick) => ({
                label: pick.subject,
                value: pick.subject,
                badge: pick.types.map((t) => <TypeBadge key={t} type={t} />),
              }))}
            title="Select subject"
            searchPlaceholder="Search subjects..."
          />
        )}
      </div>
    </div>
  );
}
