from pydantic import BaseModel, Field
from typing import Literal


class DegreePreference(BaseModel):
    rank: int = Field(..., ge=1, description="Priority rank (1 = highest)")
    degree: str = Field(..., description="Degree name as it appears in the ASP data")


class Constraint(BaseModel):
    type: Literal["force_modality", "exclude_modality", "require_subject", "exclude_subject"]
    value: str


class SolveRequest(BaseModel):
    preferences: list[DegreePreference] = Field(..., min_length=1)
    constraints: list[Constraint] = Field(default_factory=list)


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
    subjects: list[SubjectEntry]
    score: int | None = None
    degree_scores: list[DegreeScore] = []
    open_picks: list[OpenPick] = []


class SolveResponse(BaseModel):
    plans: list[Plan]


class OpenPicksRequest(BaseModel):
    preferences: list[DegreePreference]
    modality: str
    curso2_subjects: list[str]
    curso1_fixed: list[str] = []


class OpenPicksResponse(BaseModel):
    open_picks: list[OpenPick]


class CautiousPicksRequest(BaseModel):
    curso2_subjects: list[str] = Field(..., min_length=1, description="Fixed second course subjects")


class Dependency(BaseModel):
    curso2_subject: str
    curso1_subject: str


class CautiousPicksResponse(BaseModel):
    mandatory_subjects: list[str] = Field(description="First course subjects that must be picked")
    dependencies: list[Dependency] = Field(description="Dependencies between curso2 and curso1 subjects")
