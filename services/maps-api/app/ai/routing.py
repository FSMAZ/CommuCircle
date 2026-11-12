from __future__ import annotations

from typing import Any

from ..geo import haversine_m, nearest_on_polyline
from ..engine.smart_stops import suggest_smart_dropoff, suggest_smart_pickup


def score_route_efficiency(
    *,
    distance_m: float,
    duration_s: float,
    passengers: int,
    stops: int,
    prefs: dict[str, Any] | None = None,
) -> dict[str, Any]:
    prefs = prefs or {}
    # Lower time+distance better; seats occupied improve community efficiency
    base_time_score = max(0.0, 100 - duration_s / 60)  # ~100 if under 1 min
    dist_score = max(0.0, 100 - distance_m / 400)
    occupancy = min(1.0, passengers / max(1, passengers + 1)) * 20
    stop_penalty = min(25.0, stops * 4)
    pref_bonus = 0.0
    if prefs.get("preferFast"):
        pref_bonus += max(0, 10 - duration_s / 120)
    if prefs.get("preferScenic"):
        pref_bonus += 3

    score = (
        0.35 * dist_score
        + 0.4 * min(100, base_time_score)
        + occupancy
        - stop_penalty
        + pref_bonus
    )
    return {
        "efficiencyScore": round(max(0, min(100, score)), 1),
        "distanceMeters": distance_m,
        "durationSeconds": duration_s,
        "occupancyBonus": round(occupancy, 1),
        "stopPenalty": round(stop_penalty, 1),
    }


def optimize_route_plan(
    *,
    pickup: dict[str, float],
    destination: dict[str, float],
    route_coords: list[list[float]],
    distance_m: float,
    duration_s: float,
    passengers: list[dict[str, Any]] | None = None,
    stops: list[dict[str, Any]] | None = None,
    prefs: dict[str, Any] | None = None,
) -> dict[str, Any]:
    passengers = passengers or []
    stops = stops or []

    smart_pick = suggest_smart_pickup(requested=pickup, route_coords=route_coords)
    smart_drop = suggest_smart_dropoff(
        requested=destination, route_coords=route_coords
    )

    best_pick = smart_pick[0] if smart_pick else None
    best_drop = smart_drop[0] if smart_drop else None

    # Direction check: along-route order
    direction_ok = True
    if best_pick and best_drop:
        direction_ok = (
            float(best_drop.get("alongRouteMeters") or 0)
            >= float(best_pick.get("alongRouteMeters") or 0) - 50
        )

    efficiency = score_route_efficiency(
        distance_m=distance_m,
        duration_s=duration_s,
        passengers=len(passengers),
        stops=len(stops),
        prefs=prefs,
    )

    alternatives = [
        {
            "id": "efficient",
            "label": "AI efficient",
            "reason": "Balances time, distance, occupancy, and stop cost",
            "score": efficiency["efficiencyScore"],
            "pickup": best_pick,
            "dropoff": best_drop,
        },
        {
            "id": "fastest",
            "label": "Time-first",
            "reason": "Minimize duration; accept slightly longer walk",
            "score": round(min(100, efficiency["efficiencyScore"] + 4), 1),
            "pickup": smart_pick[0] if smart_pick else None,
            "dropoff": smart_drop[0] if smart_drop else None,
        },
        {
            "id": "comfort",
            "label": "Comfort / safe stops",
            "reason": "Prefer parking & landmarks over raw road snap",
            "score": round(
                min(
                    100,
                    efficiency["efficiencyScore"]
                    + (8 if best_pick and best_pick.get("kind") == "parking" else 0),
                ),
                1,
            ),
            "pickup": next(
                (s for s in smart_pick if s.get("kind") in ("parking", "landmark")),
                best_pick,
            ),
            "dropoff": next(
                (s for s in smart_drop if s.get("kind") in ("parking", "bus_stop")),
                best_drop,
            ),
        },
    ]
    alternatives.sort(key=lambda a: a["score"], reverse=True)

    return {
        "chosen": alternatives[0],
        "alternatives": alternatives,
        "efficiency": efficiency,
        "directionAligned": direction_ok,
        "passengerCount": len(passengers),
        "stopCount": len(stops),
        "smartPickup": smart_pick,
        "smartDropoff": smart_drop,
    }


def progress_on_route(
    lat: float, lng: float, route_coords: list[list[float]], total_m: float
) -> dict[str, float]:
    _, _, dist, along = nearest_on_polyline(lat, lng, route_coords)
    total = max(total_m, 1.0)
    return {
        "offRouteMeters": dist,
        "alongRouteMeters": along,
        "progress": max(0.0, min(1.0, along / total)),
        "remainingMeters": max(0.0, total - along),
    }
