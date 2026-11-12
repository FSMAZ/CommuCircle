from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any


def predict_eta(
    *,
    remaining_meters: float,
    base_duration_seconds: float,
    progress: float = 0.0,
    historical_speed_mps: float | None = None,
    traffic_factor: float = 1.08,
    off_route_meters: float = 0.0,
) -> dict[str, Any]:
    speed = historical_speed_mps or 8.5
    model_s = remaining_meters / max(speed, 1.0)
    blend = 0.55 * model_s + 0.45 * max(0.0, base_duration_seconds * (1 - progress))
    delay = blend * (traffic_factor - 1)
    if off_route_meters > 120:
        delay += off_route_meters / 2.5

    total = blend + delay
    confidence = 0.88
    confidence -= min(0.25, off_route_meters / 800)
    confidence -= min(0.15, abs(traffic_factor - 1) * 0.5)
    confidence = max(0.4, min(0.95, confidence))

    now = datetime.now(timezone.utc)
    early = now + timedelta(seconds=total * 0.9)
    late = now + timedelta(seconds=total * 1.15)

    return {
        "etaSeconds": round(total, 1),
        "delaySeconds": round(delay, 1),
        "confidence": round(confidence, 2),
        "arrivalWindow": {
            "earliestIso": early.isoformat(),
            "latestIso": late.isoformat(),
            "centerIso": (now + timedelta(seconds=total)).isoformat(),
        },
        "trafficFactor": traffic_factor,
        "model": "hybrid_historical_corridor_v1",
    }
