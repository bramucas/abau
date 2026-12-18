"""Run the ASP programs with clingo and assemble the API responses.

This is the only module that creates `clingo.Control` objects. Building the
ASP text lives in `app.utils.asp_instance` and reading the atoms back in
`app.utils.asp_parsing`.
"""

import logging
from pathlib import Path

import clingo

from app.config import settings
from app.models import (
    Constraint,
    OpenPick,
    OpenPicksRequest,
    OpenPicksResponse,
    Plan,
    SolveRequest,
    SolveResponse,
)
from app.utils.asp_instance import build_instance_lp, build_plan_lp
from app.utils.asp_parsing import parse_mandatory_picks, parse_open_picks, parse_plan

logger = logging.getLogger(__name__)

MAX_PLANS = 5

_OPTIMISE_PROGRAM = "abau_optimize_2nd_course.lp"
_BRAVE_PROGRAM = "abau_find_brave_cons.lp"
_CAUTIOUS_PROGRAM = "abau_find_cautious_picks.lp"

# Must stay identical to the #maximize statement in abau_proj/utils/optimize_course.lp.
_OBJECTIVE_SUM = "#sum{ Coef*I, Grado, Asig : importancia(I,Grado), s(curso2, Asig), weight(Grado,Asig,Coef) }"

ScoredModel = tuple[list[int], list[clingo.Symbol]]


def _program_path(name: str) -> str:
    return str(Path(settings.asp_dir) / name)


def _grounded_control(arguments: list[str], program: str, instance_lp: str) -> clingo.Control:
    ctl = clingo.Control(arguments)
    ctl.load(_program_path(program))
    ctl.add("base", [], instance_lp)
    ctl.ground([("base", [])])
    return ctl


_BRAVE_ARGUMENTS = ["--enum-mode=brave", "--models=0"]
_CAUTIOUS_ARGUMENTS = ["--enum-mode=cautious", "--project=auto"]


def _final_consequences(arguments: list[str], program: str, instance_lp: str) -> list[clingo.Symbol]:
    """Atoms of the last model under brave/cautious enumeration, which holds the final consequences."""
    ctl = _grounded_control(arguments, program, instance_lp)
    last: list[clingo.Symbol] = []
    with ctl.solve(yield_=True) as handle:
        for model in handle:
            last = list(model.symbols(shown=True))
    return last


def _top_plans(instance_lp: str, max_plans: int) -> list[ScoredModel]:
    """Best plans by objective value, going down one cost level at a time.

    clingo has no top-N mode, so each round enumerates the optimal models
    (optN) after forbidding every value already returned, until there are
    max_plans plans or no more models. Ties inside a level are cut in clingo's
    order. Based on https://github.com/potassco/clingo/issues/110
    """
    plans: list[ScoredModel] = []
    seen_values: list[int] = []

    while len(plans) < max_plans:
        exclusions = [f":- {_OBJECTIVE_SUM} >= {value}." for value in seen_values]
        ctl = _grounded_control(
            ["--opt-mode=optN", f"--models={max_plans}", "--project=auto"],
            _OPTIMISE_PROGRAM,
            "\n".join([instance_lp, *exclusions]),
        )
        logger.info("Top-N round %d", len(seen_values) + 1)

        level: list[ScoredModel] = []
        with ctl.solve(yield_=True) as handle:
            for model in handle:
                if model.optimality_proven:
                    level.append((list(model.cost), list(model.symbols(shown=True))))
        if not level:
            break

        plans.extend(level)
        seen_values.append(-level[0][0][0])  # clingo minimises, so the cost is the negated value
        logger.debug("Level %d: %d plans, %d in total", len(seen_values), len(level), len(plans))

    return plans[:max_plans]


def _mandatory_curso1(plan_lp: str) -> list[str]:
    """1st-year subjects in every valid completion of the plan (cautious consequences)."""
    atoms = _final_consequences(_CAUTIOUS_ARGUMENTS, _CAUTIOUS_PROGRAM, plan_lp)
    return parse_mandatory_picks(atoms, "curso1")


def _open_picks(plan_lp: str) -> list[OpenPick]:
    """Subjects and types available in some valid completion of the plan (brave consequences)."""
    atoms = _final_consequences(_BRAVE_ARGUMENTS, _BRAVE_PROGRAM, plan_lp)
    return parse_open_picks(atoms)


def _complete_plan(plan: Plan, constraints: list[Constraint]) -> None:
    """Fill in the 1st-year subjects the plan forces and the options left for the rest."""
    curso2_subjects = [s.subject for s in plan.subjects if s.subject]
    plan.mandatory_curso1 = _mandatory_curso1(
        build_plan_lp(plan.modality, curso2_subjects, [], constraints)
    )
    plan.open_picks = _open_picks(
        build_plan_lp(plan.modality, curso2_subjects, plan.mandatory_curso1, constraints)
    )


def solve(request: SolveRequest) -> SolveResponse | None:
    """Top plans for the request, or None when no valid plan satisfies its constraints.

    1. Top plans, projected on modality and 2nd-year subjects.
    2. For each plan: cautious for the 1st-year subjects it forces, then brave
       for the types of the fixed subjects and the options for the empty slots.
    """
    instance_lp = build_instance_lp(request.preferences, request.constraints, request.decay)
    logger.debug("Instance:\n%s", instance_lp)

    top = _top_plans(instance_lp, MAX_PLANS)
    if not top:
        logger.debug("No valid plan")
        return None

    plans = [parse_plan(atoms, score=-cost[0] if cost else None) for cost, atoms in top]
    for plan in plans:
        _complete_plan(plan, request.constraints)

    logger.info("Returning %d plans", len(plans))
    return SolveResponse(plans=plans)


def solve_open_picks(request: OpenPicksRequest) -> OpenPicksResponse:
    """Options for the plan as the student has it now, called after every change."""
    plan_lp = build_plan_lp(
        request.modality,
        request.curso2_subjects,
        request.curso1_fixed,
        request.constraints,
    )
    return OpenPicksResponse(open_picks=_open_picks(plan_lp))
