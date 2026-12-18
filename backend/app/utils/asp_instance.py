"""Build the ASP text that the API adds to the encodings in abau_proj/.

Pure functions: no clingo calls, no I/O. Every string value goes through
`_asp_string`, so that is the single place to harden quoting.
"""

from app.models import DEFAULT_IMPORTANCE_DECAY, Constraint, DegreePreference

_IMPORTANCE_BASE = 100


def rank_to_importance(rank: int, decay: float = DEFAULT_IMPORTANCE_DECAY) -> int:
    """Convert a 1-based preference rank into the integer importance used by the objective.

    Rank 1 gets 100 and each following rank keeps `decay` of the previous one.
    With the default 0.9: 100, 90, 81, 73, 66..., as described in the paper
    (section 7.1).
    """
    return round(_IMPORTANCE_BASE * decay ** (rank - 1))


def _asp_string(value: str) -> str:
    return f'"{value}"'


def preference_facts(
    preferences: list[DegreePreference],
    decay: float = DEFAULT_IMPORTANCE_DECAY,
) -> list[str]:
    return [
        f"importancia({rank_to_importance(p.rank, decay)}, {_asp_string(p.degree)})."
        for p in preferences
    ]


def _constraint_rule(constraint: Constraint) -> str:
    value = _asp_string(constraint.value)
    match constraint.type:
        case "force_modality":
            return f":- not s_mod({value})."
        case "exclude_modality":
            return f":- s_mod({value})."
        case "require_subject":
            return f":- not s(_, {value})."
        case "exclude_subject":
            return f":- s(_, {value})."


def build_instance_lp(
    preferences: list[DegreePreference],
    constraints: list[Constraint],
    decay: float = DEFAULT_IMPORTANCE_DECAY,
) -> str:
    """Instance for the optimisation program: preferences plus user constraints."""
    lines = preference_facts(preferences, decay)
    lines += [_constraint_rule(c) for c in constraints]
    return "\n".join(lines)


def build_plan_lp(
    modality: str,
    curso2_subjects: list[str],
    curso1_subjects: list[str],
    constraints: list[Constraint],
) -> str:
    """Instance for the cautious and brave programs.

    Fixes one plan, as far as it is known, and adds the user constraints. No
    preferences: those programs have no objective, so importance facts would
    change nothing.
    """
    lines = [_constraint_rule(c) for c in constraints]
    lines.append(f":- not s_mod({_asp_string(modality)}).")
    lines += [f":- not s(curso2, {_asp_string(s)})." for s in curso2_subjects]
    lines += [f":- not s(curso1, {_asp_string(s)})." for s in curso1_subjects]
    return "\n".join(lines)
