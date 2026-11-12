from __future__ import annotations

import math
from datetime import datetime
from typing import Any

from ..geo import haversine_m, nearest_on_polyline
from .state import DEFAULT_CORRIDOR_M


def _parse_departure(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        # datetime-local often comes without timezone
        return datetime.fromisoformat(value)
    except ValueError:
        return None


def corridor_match(
    point_lat: float,
    point_lng: float,
    route_coords: list[list[float]],
    corridor_m: float,
) -> dict[str, Any]:
    n_lat, n_lng, dist, along = nearest_on_polyline(
        point_lat, point_lng, route_coords
    )
    return {
        "nearest": {"lat": n_lat, "lng": n_lng},
        "distanceMeters": dist,
        "alongRouteMeters": along,
        "insideCorridor": dist <= corridor_m,
        "walkMinutes": dist / 80.0,
    }


def estimate_detour_seconds(
    pickup_along_m: float,
    dropoff_along_m: float,
    route_distance_m: float,
    route_duration_s: float,
) -> float:
    """Detour vs driving full route — based on along-route span efficiency."""
    if route_distance_m <= 0 or route_duration_s <= 0:
        return 0.0
    span = abs(dropoff_along_m - pickup_along_m)
    # Ideal passenger segment vs full trip; leftover is relative inefficiency
    coverage = min(1.0, span / route_distance_m)
    # Small penalty when pickup is far past start (driver already near destination)
    backtrack = max(0.0, pickup_along_m - dropoff_along_m)
    speed = route_distance_m / route_duration_s
    return (backtrack / max(speed, 1e-3)) + (1.0 - coverage) * 60.0


def score_match(
    *,
    pickup_dist_m: float,
    dropoff_dist_m: float,
    detour_s: float,
    seats_available: int,
    departure_at: str | None,
    driver_prefs: dict[str, Any] | None,
    passenger_prefs: dict[str, Any] | None,
    corridor_m: float = DEFAULT_CORRIDOR_M,
) -> dict[str, float]:
    """
    Compatibility 0–100. Higher = better route fit for community rides.
    Always corridor-based distances (route-projected), never pure crow-flies alone.
    """
    driver_prefs = driver_prefs or {}
    passenger_prefs = passenger_prefs or {}

    # Pickup / destination proximity within corridor (route distance)
    pick_score = max(0.0, 1.0 - pickup_dist_m / max(corridor_m, 1)) * 28
    drop_score = max(0.0, 1.0 - dropoff_dist_m / max(corridor_m, 1)) * 28
    detour_score = max(0.0, 1.0 - min(detour_s, 900) / 900) * 18
    seat_score = min(1.0, seats_available / 3) * 10

    # Departure alignment (±2h window)
    dep_score = 8.0
    dep = _parse_departure(departure_at)
    pref_dep = _parse_departure(passenger_prefs.get("departureAt"))
    if dep and pref_dep:
        delta_min = abs((dep - pref_dep).total_seconds()) / 60
        dep_score = max(0.0, 1.0 - delta_min / 120) * 8

    pref_score = 8.0
    penalties = 0.0
    if driver_prefs.get("womenOnly") and not passenger_prefs.get("womenOk", True):
        penalties += 40
    if driver_prefs.get("smokingAllowed") is False and passenger_prefs.get(
        "smokes"
    ):
        penalties += 8
    if (
        driver_prefs.get("ac") == "ac"
        and passenger_prefs.get("preferAc") is False
    ):
        pref_score -= 2
    if driver_prefs.get("music") == "none" and passenger_prefs.get("wantsMusic"):
        pref_score -= 2

    total = (
        pick_score
        + drop_score
        + detour_score
        + seat_score
        + dep_score
        + max(0.0, pref_score)
        - penalties
    )
    total = max(0.0, min(100.0, total))

    return {
        "score": round(total, 1),
        "pickupScore": round(pick_score, 1),
        "dropoffScore": round(drop_score, 1),
        "detourScore": round(detour_score, 1),
        "seatScore": round(seat_score, 1),
        "departureScore": round(dep_score, 1),
        "preferenceScore": round(max(0.0, pref_score), 1),
    }


def match_passenger_to_rides(
    *,
    pickup: dict[str, float],
    destination: dict[str, float],
    rides: list[dict[str, Any]],
    corridor_m: float,
    passenger_prefs: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []

    for ride in rides:
        status = ride.get("status", "published")
        if status not in ("published", "searching", "matched", "in_progress"):
            continue
        seats = int(
            ride.get("details", {}).get("seatsAvailable")
            or ride.get("remainingSeats")
            or 0
        )
        if seats < 1:
            continue

        coords = ride.get("coordinates") or []
        if len(coords) < 2:
            # try decode not available here — skip
            continue

        pick = corridor_match(
            pickup["lat"], pickup["lng"], coords, corridor_m
        )
        drop = corridor_match(
            destination["lat"], destination["lng"], coords, corridor_m
        )
        if not pick["insideCorridor"] or not drop["insideCorridor"]:
            continue

        # Passenger should board before alighting along the route
        if drop["alongRouteMeters"] + 80 < pick["alongRouteMeters"]:
            continue

        detour = estimate_detour_seconds(
            pick["alongRouteMeters"],
            drop["alongRouteMeters"],
            float(ride.get("distanceMeters") or 0),
            float(ride.get("durationSeconds") or 0),
        )
        details = ride.get("details") or {}
        scored = score_match(
            pickup_dist_m=pick["distanceMeters"],
            dropoff_dist_m=drop["distanceMeters"],
            detour_s=detour,
            seats_available=seats,
            departure_at=details.get("departureAt"),
            driver_prefs={
                "womenOnly": details.get("womenOnly"),
                "smokingAllowed": details.get("smokingAllowed"),
                "ac": details.get("ac"),
                "music": details.get("music"),
            },
            passenger_prefs=passenger_prefs,
            corridor_m=corridor_m,
        )

        results.append(
            {
                "rideId": ride.get("rideId"),
                "score": scored["score"],
                "breakdown": scored,
                "corridorMeters": corridor_m,
                "pickup": {
                    **pick,
                    "requested": pickup,
                    "suggested": pick["nearest"],
                },
                "destination": {
                    **drop,
                    "requested": destination,
                    "suggested": drop["nearest"],
                },
                "detourSeconds": round(detour, 1),
                "summary": ride.get("summary"),
                "details": details,
                "driver": ride.get("driver")
                or {
                    "id": ride.get("driverId") or "driver-lab",
                    "name": "CommuCircle Driver",
                    "rating": 4.9,
                    "vehicle": {
                        "type": details.get("vehicleType", "car"),
                        "label": details.get("vehicleType", "car").upper(),
                    },
                },
                "remainingSeats": seats,
                "status": status,
                "etaIso": ride.get("etaIso"),
                "distanceMeters": ride.get("distanceMeters"),
                "durationSeconds": ride.get("durationSeconds"),
            }
        )

    results.sort(key=lambda r: r["score"], reverse=True)
    return results


def bearing_deg(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    φ1, φ2 = math.radians(lat1), math.radians(lat2)
    Δλ = math.radians(lng2 - lng1)
    y = math.sin(Δλ) * math.cos(φ2)
    x = math.cos(φ1) * math.sin(φ2) - math.sin(φ1) * math.cos(φ2) * math.cos(
        Δλ
    )
    return (math.degrees(math.atan2(y, x)) + 360) % 360
