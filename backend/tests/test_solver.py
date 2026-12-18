import pytest
from pydantic import ValidationError

from app.models import Constraint, DegreePreference, OpenPicksRequest, SolveRequest
from app.services.solver_service import solve, solve_open_picks
from app.utils.asp_instance import build_instance_lp


# ── build_instance_lp unit tests ─────────────────────────────────────────────

def test_build_encodes_preferences():
    lp = build_instance_lp(
        [DegreePreference(rank=1, degree="Medicina"), DegreePreference(rank=2, degree="Psicoloxía")],
        [],
    )
    assert 'importancia(100, "Medicina").' in lp
    assert 'importancia(90, "Psicoloxía").' in lp


def test_build_uses_custom_decay():
    lp = build_instance_lp(
        [DegreePreference(rank=1, degree="Medicina"), DegreePreference(rank=3, degree="Psicoloxía")],
        [],
        decay=0.5,
    )
    assert 'importancia(100, "Medicina").' in lp
    assert 'importancia(25, "Psicoloxía").' in lp


@pytest.mark.parametrize("decay", [0, -0.1, 1.01])
def test_solve_request_rejects_decay_out_of_range(decay):
    with pytest.raises(ValidationError):
        SolveRequest(preferences=[DegreePreference(rank=1, degree="Medicina")], decay=decay)


def test_build_force_modality():
    lp = build_instance_lp(
        [DegreePreference(rank=1, degree="Medicina")],
        [Constraint(type="force_modality", value="Ciencias")],
    )
    assert ':- not s_mod("Ciencias").' in lp


def test_build_exclude_modality():
    lp = build_instance_lp(
        [DegreePreference(rank=1, degree="Medicina")],
        [Constraint(type="exclude_modality", value="Humanidades")],
    )
    assert ':- s_mod("Humanidades").' in lp


def test_build_require_subject():
    lp = build_instance_lp(
        [DegreePreference(rank=1, degree="Medicina")],
        [Constraint(type="require_subject", value="Bioloxía")],
    )
    assert ':- not s(_, "Bioloxía").' in lp


def test_build_exclude_subject():
    lp = build_instance_lp(
        [DegreePreference(rank=1, degree="Medicina")],
        [Constraint(type="exclude_subject", value="Bioloxía")],
    )
    assert ':- s(_, "Bioloxía").' in lp


def test_build_multiple_constraints():
    lp = build_instance_lp(
        [DegreePreference(rank=1, degree="Medicina")],
        [
            Constraint(type="force_modality", value="Ciencias"),
            Constraint(type="exclude_subject", value="Física"),
        ],
    )
    assert ':- not s_mod("Ciencias").' in lp
    assert ':- s(_, "Física").' in lp


def test_build_no_constraints_produces_only_importancia():
    lp = build_instance_lp(
        [DegreePreference(rank=1, degree="Medicina")],
        [],
    )
    assert ":-" not in lp
    assert 'importancia(100, "Medicina").' in lp


# ── solver integration tests ───────────────────────────────────────────────────

def test_solve_returns_plans():
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[],
    ))
    assert result is not None
    assert len(result.plans) > 0


def test_force_modality_respected():
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[Constraint(type="force_modality", value="Ciencias")],
    ))
    assert result is not None
    assert all(p.modality == "Ciencias" for p in result.plans)


def test_exclude_modality_respected():
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[Constraint(type="exclude_modality", value="Ciencias")],
    ))
    assert result is not None
    assert all(p.modality != "Ciencias" for p in result.plans)


def test_require_subject_respected():
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[Constraint(type="require_subject", value="Bioloxía")],
    ))
    assert result is not None
    assert all(
        "Bioloxía" in {s.subject for s in p.subjects}
        for p in result.plans
    )


def test_exclude_subject_respected():
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[Constraint(type="exclude_subject", value="Bioloxía")],
    ))
    assert result is not None
    assert all(
        "Bioloxía" not in {s.subject for s in p.subjects}
        for p in result.plans
    )


def test_dependency_returned_for_subject_with_dep():
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[
            Constraint(type="force_modality", value="Ciencias"),
            Constraint(type="require_subject", value="Matemáticas II"),
        ],
    ))
    assert result is not None
    mate2_entries = [
        s for p in result.plans for s in p.subjects if s.subject == "Matemáticas II"
    ]
    assert mate2_entries, "Matemáticas II not found in any plan"
    assert all("Matemáticas I" in s.depends_on for s in mate2_entries)


def test_no_dependency_for_subject_without_dep():
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Administración e Dirección de Empresas")],
        constraints=[
            Constraint(type="require_subject", value="Empresa e Deseño de Modelos de Negocio"),
        ],
    ))
    assert result is not None
    empresa_entries = [
        s for p in result.plans for s in p.subjects
        if s.subject == "Empresa e Deseño de Modelos de Negocio"
    ]
    assert empresa_entries, "Empresa e Deseño de Modelos de Negocio not found in any plan"
    assert all(s.depends_on == [] for s in empresa_entries)


def _curso2(plan):
    return [s.subject for s in plan.subjects if s.subject]


def test_mandatory_curso1_includes_single_modality_compulsory():
    # Matemáticas Xerais is the only 2.A subject of 1st year in Xeral, and no
    # 2nd-year subject depends on it: only the per-plan cautious can find it.
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[Constraint(type="force_modality", value="Xeral")],
    ))
    assert result is not None
    assert all("Matemáticas Xerais" in p.mandatory_curso1 for p in result.plans)


def test_mandatory_curso1_resolves_alternative_dependencies():
    # MACS II needs MACS I or Matemáticas I; Matemáticas II needs Matemáticas I.
    # With both, Matemáticas I covers MACS II, so MACS I must not be forced.
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[
            Constraint(type="force_modality", value="Ciencias"),
            Constraint(type="require_subject", value="Matemáticas II"),
            Constraint(type="require_subject", value="Matemáticas Aplicadas ás Ciencias Sociais II"),
        ],
    ))
    assert result is not None
    for plan in result.plans:
        assert "Matemáticas I" in plan.mandatory_curso1
        assert "Matemáticas Aplicadas ás Ciencias Sociais I" not in plan.mandatory_curso1


def test_mandatory_curso1_includes_single_alternative_dependencies():
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[],
    ))
    assert result is not None
    for plan in result.plans:
        for subject in plan.subjects:
            if len(subject.depends_on) == 1:
                assert subject.depends_on[0] in plan.mandatory_curso1


def test_mandatory_curso1_includes_user_required_first_year_subject():
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[Constraint(type="require_subject", value="Latín I")],
    ))
    assert result is not None
    assert all("Latín I" in p.mandatory_curso1 for p in result.plans)


def test_plan_open_picks_cover_fixed_subjects():
    # The brave call gives the types of every subject already in the plan.
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[],
    ))
    assert result is not None
    for plan in result.plans:
        picked = {(p.course, p.subject) for p in plan.open_picks}
        assert all(("curso2", s) in picked for s in _curso2(plan))
        assert all(("curso1", s) in picked for s in plan.mandatory_curso1)


def test_open_picks_respect_user_exclusions():
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[Constraint(type="force_modality", value="Ciencias")],
    ))
    assert result is not None
    plan = result.plans[0]
    request = OpenPicksRequest(
        modality=plan.modality,
        curso2_subjects=_curso2(plan),
        curso1_fixed=plan.mandatory_curso1,
        constraints=[Constraint(type="exclude_subject", value="Debuxo Técnico I")],
    )
    without_exclusion = solve_open_picks(request.model_copy(update={"constraints": []}))
    with_exclusion = solve_open_picks(request)
    assert "Debuxo Técnico I" in {p.subject for p in without_exclusion.open_picks}
    assert "Debuxo Técnico I" not in {p.subject for p in with_exclusion.open_picks}


def test_open_picks_shrink_after_a_choice():
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[Constraint(type="force_modality", value="Ciencias")],
    ))
    assert result is not None
    plan = result.plans[0]
    options = [
        p.subject for p in plan.open_picks
        if p.course == "curso1" and p.subject not in plan.mandatory_curso1
    ]
    assert options
    after = solve_open_picks(OpenPicksRequest(
        modality=plan.modality,
        curso2_subjects=_curso2(plan),
        curso1_fixed=[*plan.mandatory_curso1, options[0]],
    ))
    curso1_after = {p.subject for p in after.open_picks if p.course == "curso1"}
    assert options[0] in curso1_after
    assert curso1_after <= {p.subject for p in plan.open_picks if p.course == "curso1"}


def test_conflicting_constraints_returns_none():
    result = solve(SolveRequest(
        preferences=[DegreePreference(rank=1, degree="Medicina")],
        constraints=[
            Constraint(type="force_modality", value="Ciencias"),
            Constraint(type="exclude_modality", value="Ciencias"),
        ],
    ))
    assert result is None
