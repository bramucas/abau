"""Turn the atoms shown by the ASP programs into API models.

Pure functions over `clingo.Symbol`: no solving happens here. The atoms
parsed must match the #show directives in abau_proj/ (see .devin/asp-domain.md).
"""

import clingo

from app.models import DegreeScore, OpenPick, Plan, SubjectEntry, WeightEntry

CURSO2_SLOTS = 4
_ASP_WEIGHT_SCALE = 10  # weight/3 stores 0.1 and 0.2 as 1 and 2
_BASE_SCORE = 10
_MAX_WEIGHTED_BONUS = 4


def _text(symbol: clingo.Symbol) -> str:
    """Value of a constant or string argument, without ASP quoting."""
    if symbol.type == clingo.SymbolType.String:
        return symbol.string
    return str(symbol)


def _is(atom: clingo.Symbol, name: str, arity: int) -> bool:
    return atom.name == name and len(atom.arguments) == arity


def _degree_scores(weights_by_subject: dict[str, list[WeightEntry]]) -> list[DegreeScore]:
    totals: dict[str, float] = {}
    for weights in weights_by_subject.values():
        for w in weights:
            totals[w.degree] = totals.get(w.degree, 0) + w.weight
    scores = [
        DegreeScore(degree=degree, max_score=_BASE_SCORE + min(total, _MAX_WEIGHTED_BONUS))
        for degree, total in totals.items()
    ]
    return sorted(scores, key=lambda s: s.max_score, reverse=True)


def parse_plan(atoms: list[clingo.Symbol], score: int | None = None) -> Plan:
    """Build a plan from an optimisation model.

    The model only shows 2nd-year subjects, so the plan always has CURSO2_SLOTS
    2nd-year entries (padded with empty subjects) and no 1st-year ones.
    """
    modality = ""
    curso2_subjects: list[str] = []
    weights: dict[str, list[WeightEntry]] = {}
    dependencies: dict[str, list[str]] = {}

    for atom in atoms:
        if _is(atom, "s_mod", 1):
            modality = _text(atom.arguments[0])
        elif _is(atom, "s", 2):
            if _text(atom.arguments[0]) == "curso2":
                curso2_subjects.append(_text(atom.arguments[1]))
        elif _is(atom, "dependencia", 2):
            curso2_subject, curso1_subject = (_text(a) for a in atom.arguments)
            dependencies.setdefault(curso2_subject, []).append(curso1_subject)
        elif _is(atom, "selected_weight", 3):
            degree, subject = _text(atom.arguments[0]), _text(atom.arguments[1])
            weight = atom.arguments[2].number / _ASP_WEIGHT_SCALE
            weights.setdefault(subject, []).append(WeightEntry(degree=degree, weight=weight))

    padded = (curso2_subjects + [""] * CURSO2_SLOTS)[:CURSO2_SLOTS]
    subjects = [
        SubjectEntry(
            course="curso2",
            subject=subject,
            weights=weights.get(subject, []) if subject else [],
            depends_on=dependencies.get(subject, []) if subject else [],
        )
        for subject in padded
    ]

    return Plan(
        modality=modality,
        subjects=subjects,
        score=score,
        degree_scores=_degree_scores(weights),
    )


def parse_open_picks(atoms: list[clingo.Symbol]) -> list[OpenPick]:
    """Group open_pick(Course, Type, Subject) atoms by subject."""
    types: dict[tuple[str, str], list[str]] = {}
    for atom in atoms:
        if _is(atom, "open_pick", 3):
            course, kind, subject = (_text(a) for a in atom.arguments)
            types.setdefault((course, subject), []).append(kind)
    return [
        OpenPick(course=course, subject=subject, types=kinds)
        for (course, subject), kinds in types.items()
    ]


def parse_mandatory_picks(atoms: list[clingo.Symbol], course: str) -> list[str]:
    """Sorted subjects of the given course among mandatory_pick(Course, Subject) atoms."""
    return sorted(
        _text(atom.arguments[1])
        for atom in atoms
        if _is(atom, "mandatory_pick", 2) and _text(atom.arguments[0]) == course
    )
