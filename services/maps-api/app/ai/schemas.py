from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class AnalyzeRideRequest(BaseModel):
    rideId: str


class AssignRequest(BaseModel):
    pickup: dict[str, float]
    destination: dict[str, float]
    corridorMeters: float = 500


class MultiOptRequest(BaseModel):
    rideId: str
    passengers: list[dict[str, Any]] = Field(default_factory=list)


class PreferencesUpdate(BaseModel):
    userId: str
    patch: dict[str, Any]


class RecommendRequest(BaseModel):
    userId: str
    rideId: str | None = None


class RecalcRequest(BaseModel):
    rideId: str
    reason: str = "passenger_update"


class FraudGpsCheck(BaseModel):
    actorId: str
    lat: float
    lng: float
    ts: float | None = None
    accuracyM: float | None = None
    prev: dict[str, Any] | None = None


class ProviderSwitch(BaseModel):
    provider: Literal[
        "heuristic", "local", "openai", "ollama", "gemini", "claude"
    ]


class AsyncJobRequest(BaseModel):
    kind: Literal["insights", "analyze"]
    rideId: str | None = None
