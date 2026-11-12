from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class LocationUpdate(BaseModel):
    actorId: str
    role: Literal["driver", "passenger"]
    lat: float
    lng: float
    rideId: str | None = None
    heading: float | None = None
    accuracyM: float | None = None
    ts: float | None = None


class MatchSearchRequest(BaseModel):
    pickup: dict[str, float]
    destination: dict[str, float]
    corridorMeters: int = 500
    passengerId: str | None = None
    preferences: dict[str, Any] = Field(default_factory=dict)


class RideRequestCreate(BaseModel):
    rideId: str
    passenger: dict[str, Any]
    pickup: dict[str, Any]
    destination: dict[str, Any]
    score: float | None = None


class RequestRespond(BaseModel):
    accept: bool


class RideAction(BaseModel):
    action: Literal[
        "start_arriving",
        "pickup_passenger",
        "start_trip",
        "complete_stop",
        "end_ride",
        "cancel",
    ]


class SmartStopsRequest(BaseModel):
    point: dict[str, float]
    route: list[list[float]]
    kind: Literal["pickup", "dropoff"] = "pickup"


class OnlineStatus(BaseModel):
    actorId: str
    online: bool
