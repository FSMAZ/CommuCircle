from __future__ import annotations

from typing import Any


def compute_surge(
    *,
    demand: dict[str, Any],
    active_drivers: int,
    waiting_passengers: int,
    avg_wait_seconds: float = 180,
) -> dict[str, Any]:
    """
    Intelligent surge — prioritize driver incentives over blunt fare hikes.
    """
    demand_idx = float(demand.get("forecast", {}).get("nextHourDemand") or 10)
    supply = max(1, active_drivers)
    ratio = (waiting_passengers + demand_idx / 10) / supply
    wait_pressure = min(1.5, avg_wait_seconds / 300)

    raw = 1.0 + max(0.0, (ratio - 1) * 0.35) + wait_pressure * 0.15
    if demand.get("peakHour"):
        raw += 0.1
    multiplier = round(min(2.2, max(1.0, raw)), 2)

    # Prefer incentives
    incentives: list[dict[str, Any]] = []
    if multiplier >= 1.15:
        incentives.append(
            {
                "type": "driver_bonus",
                "label": "Peak zone bonus",
                "amountPkr": int(40 + (multiplier - 1) * 120),
                "reason": "Attract drivers to hotspots before raising fares",
            }
        )
    if demand.get("driverShortageRisk"):
        incentives.append(
            {
                "type": "guaranteed_fare",
                "label": "Guaranteed minimum fare",
                "amountPkr": 150,
                "reason": "Stabilize supply during shortage",
            }
        )
    if waiting_passengers > active_drivers + 2:
        incentives.append(
            {
                "type": "priority_dispatch",
                "label": "Priority matching for online drivers",
                "reason": "Clear queue faster without surge shock",
            }
        )

    fare_increase_pct = max(0, int((multiplier - 1) * 100 * 0.45))  # muted fare impact

    return {
        "multiplier": multiplier,
        "fareIncreasePercent": fare_increase_pct,
        "strategy": "incentive_first",
        "incentives": incentives,
        "balance": {
            "demandIndex": round(demand_idx, 1),
            "activeDrivers": active_drivers,
            "waitingPassengers": waiting_passengers,
            "avgWaitSeconds": avg_wait_seconds,
            "supplyDemandRatio": round(ratio, 2),
        },
        "message": (
            "Incentives prioritized; fare uplift kept minimal."
            if incentives
            else "Network balanced — no surge needed."
        ),
    }
