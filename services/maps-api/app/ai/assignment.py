from __future__ import annotations

from typing import Any

from ..engine.matching import match_passenger_to_rides
from ..geo import haversine_m


def score_driver_assignment(
    *,
    driver: dict[str, Any],
    ride: dict[str, Any],
    passenger_pickup: dict[str, float],
    passenger_dest: dict[str, float],
    corridor_m: float = 500,
) -> dict[str, Any]:
    """Score a driver for a passenger — route fit first, not nearest-only."""
    coords = ride.get("coordinates") or []
    matches = match_passenger_to_rides(
        pickup=passenger_pickup,
        destination=passenger_dest,
        rides=[ride],
        corridor_m=corridor_m,
        passenger_prefs={},
    )
    route_score = matches[0]["score"] if matches else 0.0

    loc = driver.get("location") or ride.get("driverLocation") or {}
    eta_factor = 15.0
    if loc.get("lat") is not None:
        d = haversine_m(
            loc["lat"], loc["lng"], passenger_pickup["lat"], passenger_pickup["lng"]
        )
        eta_factor = max(0.0, 20 - d / 200)

    pax_rating = float(driver.get("passengerRating") or 4.5)
    drv_rating = float(driver.get("rating") or ride.get("driver", {}).get("rating") or 4.5)
    seats = int(ride.get("remainingSeats") or 0)
    accept_rate = float(driver.get("historicalAcceptanceRate") or 0.85)
    vehicle = (ride.get("details") or {}).get("vehicleType") or "car"
    prefer = driver.get("preferredVehicle")
    vehicle_bonus = 5 if prefer and prefer == vehicle else 2

    # Direction: driver progress vs pickup along route
    progress = float((loc or {}).get("progress") or 0)
    direction = 10 * (1 - abs(progress - 0.35))  # prefer mid-route capacity

    efficiency = min(15.0, seats * 4)

    total = (
        route_score * 0.45
        + eta_factor
        + drv_rating * 3
        + pax_rating
        + accept_rate * 10
        + vehicle_bonus
        + max(0, direction)
        + efficiency
    )
    total = max(0, min(100, total))

    return {
        "driverId": driver.get("id") or ride.get("driverId"),
        "rideId": ride.get("rideId"),
        "aiScore": round(total, 1),
        "breakdown": {
            "routeCompatibility": round(route_score * 0.45, 1),
            "eta": round(eta_factor, 1),
            "driverRating": round(drv_rating * 3, 1),
            "acceptanceRate": round(accept_rate * 10, 1),
            "vehicle": vehicle_bonus,
            "direction": round(max(0, direction), 1),
            "seats": round(efficiency, 1),
        },
        "eligible": bool(matches) and seats > 0,
    }


def assign_best_driver(
    *,
    drivers: list[dict[str, Any]],
    rides: list[dict[str, Any]],
    pickup: dict[str, float],
    destination: dict[str, float],
    corridor_m: float = 500,
) -> dict[str, Any]:
    scored: list[dict[str, Any]] = []
    ride_by_driver = {r.get("driverId"): r for r in rides}
    for d in drivers:
        ride = ride_by_driver.get(d.get("id")) or next(
            (r for r in rides if r.get("driverId") == d.get("id")), None
        )
        if not ride:
            # synthesize thin ride shell from driver
            continue
        scored.append(
            score_driver_assignment(
                driver=d,
                ride=ride,
                passenger_pickup=pickup,
                passenger_dest=destination,
                corridor_m=corridor_m,
            )
        )
    # Also score rides without explicit driver list
    if not scored:
        for ride in rides:
            scored.append(
                score_driver_assignment(
                    driver=ride.get("driver") or {"id": ride.get("driverId")},
                    ride=ride,
                    passenger_pickup=pickup,
                    passenger_dest=destination,
                    corridor_m=corridor_m,
                )
            )

    scored = [s for s in scored if s.get("eligible")]
    scored.sort(key=lambda s: s["aiScore"], reverse=True)
    return {
        "best": scored[0] if scored else None,
        "candidates": scored[:10],
        "count": len(scored),
    }
