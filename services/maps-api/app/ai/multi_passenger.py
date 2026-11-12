from __future__ import annotations

import itertools
from typing import Any

from ..geo import haversine_m, nearest_on_polyline


def _along(point: dict[str, float], route: list[list[float]]) -> float:
    _, _, _, along = nearest_on_polyline(point["lat"], point["lng"], route)
    return along


def optimize_passenger_order(
    *,
    route_coords: list[list[float]],
    driver: dict[str, float],
    passengers: list[dict[str, Any]],
    fuel_l_per_km: float = 0.09,
) -> dict[str, Any]:
    """
    Optimize pickup then drop-off order along the corridor.
    Uses along-route meters (not crow-flies) with optional small permutation search.
    """
    if not passengers:
        return {
            "pickupOrder": [],
            "dropoffOrder": [],
            "totalDetourMeters": 0,
            "estimatedFuelLiters": 0,
            "totalTravelTimeSeconds": 0,
            "score": 100,
        }

    # Project each pax onto route
    enriched = []
    for p in passengers:
        pick = p.get("pickup") or {}
        drop = p.get("destination") or p.get("dropoff") or {}
        enriched.append(
            {
                **p,
                "pickupAlong": _along(pick, route_coords),
                "dropAlong": _along(drop, route_coords),
                "pickup": pick,
                "dropoff": drop,
            }
        )

    # Cap permutations for lab performance
    ids = list(range(len(enriched)))
    best: dict[str, Any] | None = None

    pick_perms = list(itertools.permutations(ids)) if len(ids) <= 5 else [tuple(sorted(ids, key=lambda i: enriched[i]["pickupAlong"]))]
    if len(ids) > 5:
        pick_perms = [tuple(sorted(ids, key=lambda i: enriched[i]["pickupAlong"]))]

    for pick_order in pick_perms[:60]:
        # Dropoffs must be after respective pickups; order by dropAlong among feasible
        remaining = list(pick_order)
        drop_order: list[int] = []
        # greedy: after all pickups simulated, sort drops by along
        drop_order = sorted(pick_order, key=lambda i: enriched[i]["dropAlong"])

        # Validate no drop before pickup in sequence timeline using along meters
        ok = all(
            enriched[i]["dropAlong"] + 40 >= enriched[i]["pickupAlong"] for i in pick_order
        )
        if not ok:
            continue

        # Path cost: driver -> picks in order -> drops in order
        points: list[dict[str, float]] = [driver]
        for i in pick_order:
            points.append(enriched[i]["pickup"])
        for i in drop_order:
            points.append(enriched[i]["dropoff"])

        dist = 0.0
        for a, b in zip(points, points[1:]):
            dist += haversine_m(a["lat"], a["lng"], b["lat"], b["lng"])
        # road factor
        dist *= 1.2
        duration = dist / 8.5
        fuel = (dist / 1000) * fuel_l_per_km

        # Ideal: sort by along only
        ideal_pick = sorted(ids, key=lambda i: enriched[i]["pickupAlong"])
        ideal_points = [driver] + [enriched[i]["pickup"] for i in ideal_pick] + [
            enriched[i]["dropoff"]
            for i in sorted(ids, key=lambda i: enriched[i]["dropAlong"])
        ]
        ideal = 0.0
        for a, b in zip(ideal_points, ideal_points[1:]):
            ideal += haversine_m(a["lat"], a["lng"], b["lat"], b["lng"]) * 1.2
        detour = max(0.0, dist - ideal)

        score = max(0.0, 100 - detour / 80 - duration / 40)
        candidate = {
            "pickupOrder": [enriched[i].get("id") or f"pax-{i}" for i in pick_order],
            "dropoffOrder": [enriched[i].get("id") or f"pax-{i}" for i in drop_order],
            "pickupSequence": [
                {
                    "id": enriched[i].get("id") or f"pax-{i}",
                    "alongRouteMeters": enriched[i]["pickupAlong"],
                    "point": enriched[i]["pickup"],
                }
                for i in pick_order
            ],
            "dropoffSequence": [
                {
                    "id": enriched[i].get("id") or f"pax-{i}",
                    "alongRouteMeters": enriched[i]["dropAlong"],
                    "point": enriched[i]["dropoff"],
                }
                for i in drop_order
            ],
            "totalDetourMeters": round(detour, 1),
            "estimatedFuelLiters": round(fuel, 3),
            "totalTravelTimeSeconds": round(duration, 1),
            "score": round(score, 1),
        }
        if best is None or candidate["score"] > best["score"]:
            best = candidate

    return best or {
        "pickupOrder": [],
        "dropoffOrder": [],
        "totalDetourMeters": 0,
        "estimatedFuelLiters": 0,
        "totalTravelTimeSeconds": 0,
        "score": 0,
    }
