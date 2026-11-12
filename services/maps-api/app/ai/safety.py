from __future__ import annotations

import time
from typing import Any

from ..geo import nearest_on_polyline


def assess_safety(
    *,
    ride: dict[str, Any],
    driver_location: dict[str, Any] | None,
    last_move_ts: float | None = None,
    expected_pickup_ts: float | None = None,
) -> dict[str, Any]:
    alerts: list[dict[str, Any]] = []
    coords = ride.get("coordinates") or []
    loc = driver_location or ride.get("driverLocation") or {}

    if loc.get("lat") is not None and len(coords) >= 2:
        _, _, off, _ = nearest_on_polyline(loc["lat"], loc["lng"], coords)
        if off > 350:
            alerts.append(
                {
                    "type": "vehicle_leaving_route",
                    "severity": "high",
                    "message": f"Vehicle {off:.0f}m off planned corridor",
                    "notify": ["passenger", "driver"],
                }
            )

    now = time.time()
    if last_move_ts and now - last_move_ts > 180 and ride.get("status") in (
        "in_progress",
        "driver_arriving",
        "passenger_picked_up",
    ):
        alerts.append(
            {
                "type": "long_stop",
                "severity": "medium",
                "message": "Vehicle stationary longer than expected",
                "notify": ["passenger"],
            }
        )

    if expected_pickup_ts and now > expected_pickup_ts + 420:
        if ride.get("status") in ("driver_accepted", "driver_arriving"):
            alerts.append(
                {
                    "type": "passenger_not_picked_up",
                    "severity": "high",
                    "message": "Pickup overdue — check-in recommended",
                    "notify": ["passenger", "driver", "admin"],
                }
            )

    # Unexpected large heading oscillation placeholder
    if loc.get("idle") and ride.get("status") == "in_progress":
        alerts.append(
            {
                "type": "unexpected_halt",
                "severity": "low",
                "message": "Idle during active trip",
                "notify": ["passenger"],
            }
        )

    return {
        "safe": len([a for a in alerts if a["severity"] == "high"]) == 0,
        "alerts": alerts,
        "checkedAt": time.time(),
    }
