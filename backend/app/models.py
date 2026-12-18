from pydantic import BaseModel, Field
from typing import Literal


class DegreePreference(BaseModel):
    rank: int = Field(..., ge=1, description="Priority rank (1 = highest)")
    degree: str = Field(..., description="Degree name as it appears in the ASP data")


class Constraint(BaseModel):
    type: Literal["force_modality", "exclude_modality", "require_subject", "exclude_subject"]
    value: str


DEFAULT_IMPORTANCE_DECAY = 0.9


class SolveRequest(BaseModel):
    preferences: list[DegreePreference] = Field(..., min_length=1)
    constraints: list[Constraint] = Field(default_factory=list)
    decay: float = Field(
        DEFAULT_IMPORTANCE_DECAY,
        gt=0,
        le=1,
        description="Importance kept from one preference rank to the next (1 = all degrees count the same)",
    )


class WeightEntry(BaseModel):
    degree: str
    weight: float


class DegreeScore(BaseModel):
    degree: str
    max_score: float


class OpenPick(BaseModel):
    course: Literal["curso1", "curso2"]
    subject: str
    types: list[Literal["oblig", "opcion", "optativa"]]


class SubjectEntry(BaseModel):
    course: Literal["curso1", "curso2"]
    subject: str
    weights: list[WeightEntry] = []
    depends_on: list[str] = []


class Plan(BaseModel):
    modality: str
    subjects: list[SubjectEntry] = Field(..., description="The 2nd-year subjects of the plan")
    score: int | None = None
    degree_scores: list[DegreeScore] = []
    mandatory_curso1: list[str] = Field(
        default_factory=list,
        description="1st-year subjects present in every valid completion of this plan (cautious consequences)",
    )
    open_picks: list[OpenPick] = Field(
        default_factory=list,
        description="Subjects and types possible in some valid completion of this plan (brave consequences)",
    )


class SolveResponse(BaseModel):
    plans: list[Plan]


class OpenPicksRequest(BaseModel):
    """The plan as the student currently has it, plus the constraints of the original request."""

    modality: str
    curso2_subjects: list[str]
    curso1_fixed: list[str] = Field(default_factory=list, description="Every 1st-year subject already in the plan")
    constraints: list[Constraint] = Field(default_factory=list)


class OpenPicksResponse(BaseModel):
    open_picks: list[OpenPick]
