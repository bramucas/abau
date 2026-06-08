import logging
import clingo
from app.config import settings
from app.models import CautiousPicksRequest, CautiousPicksResponse, Constraint, Dependency, DegreePreference, DegreeScore, OpenPick, OpenPicksRequest, OpenPicksResponse, Plan, SolveRequest, SolveResponse, SubjectEntry, WeightEntry

logger = logging.getLogger(__name__)

MAX_OPTIMAL_MODELS = 5
_WEIGHT_BASE = 100
_WEIGHT_DECAY = 0.9


def _rank_to_weight(rank: int) -> int:
    """Convert a 1-based preference rank to an integer optimization weight.

    Rank 1 (most preferred) gets _WEIGHT_BASE; each subsequent rank is
    _WEIGHT_DECAY times the previous, so preferences are spaced ~10% apart.
    """
    return round(_WEIGHT_BASE * (_WEIGHT_DECAY ** (rank - 1)))


def _build_instance_lp(
    preferences: list[DegreePreference],
    constraints: list[Constraint],
) -> str:
    lines: list[str] = []

    for pref in preferences:
        lines.append(f'importancia({_rank_to_weight(pref.rank)}, "{pref.degree}").')

    for c in constraints:
        if c.type == "force_modality":
            lines.append(f':- not s_mod("{c.value}").')
        elif c.type == "exclude_modality":
            lines.append(f':- s_mod("{c.value}").')
        elif c.type == "require_subject":
            lines.append(f':- not s(_, "{c.value}").')
        elif c.type == "exclude_subject":
            lines.append(f':- s(_, "{c.value}").')

    return "\n".join(lines)


def _parse_plan(atoms: list[clingo.Symbol], score: int | None = None) -> Plan:
    modality: str = ""
    curso2_subjects: list[str] = []
    raw_weights: dict[str, list[WeightEntry]] = {}
    raw_deps: dict[str, list[str]] = {}

    for atom in atoms:
        if atom.name == "s_mod" and len(atom.arguments) == 1:
            modality = str(atom.arguments[0]).strip('"')

        elif atom.name == "s" and len(atom.arguments) == 2:
            # Only curso2 subjects are returned by the solver now
            course = str(atom.arguments[0])
            subject = str(atom.arguments[1]).strip('"')
            if course == "curso2":
                curso2_subjects.append(subject)

        elif atom.name == "dependencia" and len(atom.arguments) == 2:
            s2 = str(atom.arguments[0]).strip('"')
            s1 = str(atom.arguments[1]).strip('"')
            raw_deps.setdefault(s2, []).append(s1)

        elif atom.name == "selected_weight" and len(atom.arguments) == 3:
            degree = str(atom.arguments[0]).strip('"')
            subject = str(atom.arguments[1]).strip('"')
            w = (atom.arguments[2].number) / 10
            raw_weights.setdefault(subject, []).append(WeightEntry(degree=degree, weight=w))

    # Build subject array - only curso2 subjects (4 slots)
    subjects: list[SubjectEntry] = []
    
    # Add 4 curso2 slots (pad with empty if needed)
    for i in range(4):
        if i < len(curso2_subjects):
            subject = curso2_subjects[i]
            subjects.append(SubjectEntry(
                course="curso2",
                subject=subject,
                weights=raw_weights.get(subject, []),
                depends_on=raw_deps.get(subject, []),  # Dependencies from solve
            ))
        else:
            subjects.append(SubjectEntry(
                course="curso2",
                subject="",  # Empty slot
                weights=[],
                depends_on=[],
            ))

    degree_totals: dict[str, int] = {}
    for weights in raw_weights.values():
        for w in weights:
            degree_totals[w.degree] = degree_totals.get(w.degree, 0) + w.weight

    degree_scores = sorted(
        [
            DegreeScore(degree=d, max_score=10 + min(total, 4))
            for d, total in degree_totals.items()
        ],
        key=lambda x: x.max_score,
        reverse=True,
    )

    return Plan(
        modality=modality, 
        subjects=subjects, 
        score=score, 
        degree_scores=degree_scores
    )


def _solve_open_picks(
    preferences: list[DegreePreference],
    modality: str,
    curso2_subjects: list[str],
    curso1_fixed: list[str] = [],
) -> list[OpenPick]:
    asp_dir = settings.asp_dir

    ctl = clingo.Control(["--enum-mode=brave", "--models=0"])
    ctl.load(str(asp_dir / "abau_find_brave_cons.lp"))

    lines: list[str] = []
    for pref in preferences:
        lines.append(f'importancia({_rank_to_weight(pref.rank)}, "{pref.degree}").')
    lines.append(f':- not s_mod("{modality}").') 
    for subj in curso2_subjects:
        lines.append(f':- not s(curso2, "{subj}").')
    for subj in curso1_fixed:
        lines.append(f':- not s(curso1, "{subj}").')

    ctl.add("base", [], "\n".join(lines))
    ctl.ground([("base", [])])

    # In brave mode the final model IS the complete brave consequence set.
    last_atoms: list[clingo.Symbol] = []
    with ctl.solve(yield_=True) as handle:
        for model in handle:
            last_atoms = list(model.symbols(shown=True))

    raw: dict[tuple[str, str], list[str]] = {}
    for atom in last_atoms:
        if atom.name == "open_pick" and len(atom.arguments) == 3:
            course = str(atom.arguments[0])
            kind = str(atom.arguments[1])
            subject = str(atom.arguments[2]).strip('"')
            raw.setdefault((course, subject), []).append(kind)

    open_picks = [OpenPick(course=course, subject=subject, types=types) for (course, subject), types in raw.items()]

    logger.debug("open_picks for %s: %d", curso2_subjects, len(open_picks))
    return open_picks


def _solve_top_n_plans(
    asp_file: str,
    instance_lp: str,
    max_plans: int = MAX_OPTIMAL_MODELS,
) -> list[tuple[list[int], list[clingo.Symbol]]]:
    """Find top N plans using iterative optN approach.
    
    Since clingo doesn't have a built-in --opt-mode=topN, we iteratively:
    1. Find all optimal models with optN
    2. Exclude models with that cost
    3. Repeat until we have N plans total
    
    This workaround is based on: https://github.com/potassco/clingo/issues/110
    """
    all_plans: list[tuple[list[int], list[clingo.Symbol]]] = []
    excluded_costs: set[int] = set()
    
    while len(all_plans) < max_plans:
        ctl = clingo.Control(["--opt-mode=optN", f"--models=5", "--project=auto"])
        ctl.load(asp_file)
        
        # Build instance with exclusion constraints
        current_instance = instance_lp
        for excluded_cost in excluded_costs:
            current_instance += f"\n :- #sum{{ Coef*I, Grado, Asig : importancia(I,Grado), s(curso2, Asig), weight(Grado,Asig,Coef) }} >= {excluded_cost}."
        
        logger.debug("current instance: \n%s", current_instance)
        ctl.add("base", [], current_instance)
        ctl.ground([("base", [])])
        logger.info("solving iteration %d for top-N plans...", len(excluded_costs) + 1)
        
        iteration_plans: list[tuple[list[int], list[clingo.Symbol]]] = []
        
        with ctl.solve(yield_=True) as handle:
            for model in handle:
                if model.optimality_proven:
                    iteration_plans.append((list(model.cost), list(model.symbols(shown=True))))
        
        if not iteration_plans:
            # No more plans found
            break
        
        # Add this tier of plans
        all_plans.extend(iteration_plans)
        
        # Exclude this cost tier for next iteration
        if iteration_plans:
            excluded_costs.add(-iteration_plans[0][0][0])  # Cost is negative
        
        logger.debug(f'found {len(iteration_plans)} plans at tier {len(excluded_costs)}, total: {len(all_plans)}')
    
    return all_plans[:max_plans]


def solve(request: SolveRequest) -> SolveResponse | None:
    asp_dir = settings.asp_dir
    
    # Step 1: Cautious reasoning to find mandatory subjects
    logger.info("Step 1: Running cautious reasoning with user constraints")
    cautious_atoms = _solve_cautious(request.constraints)
    mandatory_curso1, mandatory_curso2 = _parse_cautious_picks(cautious_atoms)
    logger.debug("Cautious picks - curso1: %s, curso2: %s", mandatory_curso1, mandatory_curso2)
    
    # Step 2: Merge mandatory subjects into constraints
    merged_constraints = list(request.constraints)
    for subject in mandatory_curso1:
        merged_constraints.append(Constraint(type="require_subject", value=subject))
    for subject in mandatory_curso2:
        merged_constraints.append(Constraint(type="require_subject", value=subject))
    
    logger.debug("Merged constraints (user + cautious): %d total", len(merged_constraints))
    
    # Step 3: Solve for optimal curso2 plans with dependencies
    instance_lp = _build_instance_lp(request.preferences, merged_constraints)
    logger.debug("instance_lp:\n%s", instance_lp)
    
    top_plans = _solve_top_n_plans(
        asp_file=str(asp_dir / "abau_optimize_2nd_course.lp"),
        instance_lp=instance_lp,
        max_plans=MAX_OPTIMAL_MODELS,
    )
    
    if not top_plans:
        logger.debug('no valid plan found')
        return None
    
    logger.debug(f'Step 3 complete: found {len(top_plans)} optimal plans')

    # Step 4: Parse plans (includes dependencies from solve)
    plans = [
        _parse_plan(atoms, score=(-cost[0]) if cost else None)
        for cost, atoms in top_plans
    ]

    # Step 5: Compute open picks for each plan
    logger.info("Step 5: Computing open picks for each plan")
    for plan in plans:
        curso2_subjects = [s.subject for s in plan.subjects if s.course == "curso2" and s.subject]
        curso1_subjects = [s.subject for s in plan.subjects if s.course == "curso1" and s.subject]
        plan.open_picks = _solve_open_picks(
            request.preferences, 
            plan.modality, 
            curso2_subjects,
            curso1_subjects  # Include curso1 subjects as fixed
        )

    logger.info(f'Returning {len(plans)} complete plans with dependencies and open picks')
    return SolveResponse(
        plans=plans,
        mandatory_curso1=mandatory_curso1,
        mandatory_curso2=mandatory_curso2
    )


def solve_open_picks(request: OpenPicksRequest) -> OpenPicksResponse:
    picks = _solve_open_picks(
        request.preferences,
        request.modality,
        request.curso2_subjects,
        request.curso1_fixed,
    )
    return OpenPicksResponse(open_picks=picks)


def _solve_cautious(constraints: list[Constraint]) -> list[clingo.Symbol]:
    """Solve for cautious consequences given user constraints."""
    asp_dir = settings.asp_dir
    
    ctl = clingo.Control(["--enum-mode=cautious", "--project=auto"])
    ctl.load(str(asp_dir / "abau_find_cautious_picks.lp"))
    
    # Build instance from constraints (same as main solve)
    instance_lp = _build_instance_lp(preferences=[], constraints=constraints)
    
    logger.debug("cautious picks instance_lp:\n%s", instance_lp)
    ctl.add("base", [], instance_lp)
    ctl.ground([("base", [])])
    logger.info("grounding done, solving for cautious picks...")
    
    # Collect cautious consequences
    last_atoms: list[clingo.Symbol] = []
    with ctl.solve(yield_=True) as handle:
        for model in handle:
            last_atoms = list(model.symbols(shown=True))
    
    return last_atoms


def _parse_cautious_picks(atoms: list[clingo.Symbol]) -> tuple[list[str], list[str]]:
    """Parse cautious consequences into mandatory curso1 and curso2 subjects."""
    mandatory_curso1: set[str] = set()
    mandatory_curso2: set[str] = set()
    
    for atom in atoms:
        if atom.name == "mandatory_pick" and len(atom.arguments) == 2:
            course = str(atom.arguments[0])
            subject = str(atom.arguments[1]).strip('"')
            if course == "curso1":
                mandatory_curso1.add(subject)
            elif course == "curso2":
                mandatory_curso2.add(subject)
    
    return list(mandatory_curso1), list(mandatory_curso2)


def solve_cautious_picks(request: CautiousPicksRequest) -> CautiousPicksResponse:
    """Find mandatory subjects using cautious reasoning given user constraints."""
    logger.debug("Solving cautious picks with constraints: %s", request.constraints)
    
    atoms = _solve_cautious(request.constraints)
    logger.debug("Raw cautious atoms: %s", [str(a) for a in atoms])
    
    mandatory_curso1, mandatory_curso2 = _parse_cautious_picks(atoms)
    
    logger.debug("Found %d mandatory curso1 subjects: %s", len(mandatory_curso1), mandatory_curso1)
    logger.debug("Found %d mandatory curso2 subjects: %s", len(mandatory_curso2), mandatory_curso2)
    
    return CautiousPicksResponse(
        mandatory_curso1=mandatory_curso1,
        mandatory_curso2=mandatory_curso2
    )
