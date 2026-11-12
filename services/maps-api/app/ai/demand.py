from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone
from typing import Any


# Seed historical patterns for Pakistan metro corridors (lab bootstrap)
_SEED_HOTSPOTS = [
    {"lat": 24.8607, "lng": 67.0011, "weight": 12, "label": "Karachi Saddar"},
    {"lat": 24.813, "lng": 67.03, "weight": 18, "label": "Clifton"},
    {"lat": 24.807, "lng": 67.07, "weight": 22, "label": "DHA"},
    {"lat": 24.92, "lng": 67.09, "weight": 16, "label": "Gulshan"},
    {"lat": 24.90, "lng": 67.15, "weight": 14, "label": "Airport Rd"},
    {"lat": 31.5204, "lng": 74.3587, "weight": 15, "label": "Lahore center"},
    {"lat": 33.6844, "lng": 73.0479, "weight": 11, "label": "Islamabad"},
]


def _hour_factor(hour: int) -> float:
    # Morning / evening peaks
    if hour in (8, 9, 17, 18, 19):
        return 1.55
    if hour in (7, 10, 16, 20):
        return 1.25
    if 0 <= hour <= 5:
        return 0.45
    return 1.0


def predict_demand(
    rides: list[dict[str, Any]],
    *,
    now: datetime | None = None,
) -> dict[str, Any]:
    now = now or datetime.now(timezone.utc)
    hour = now.hour
    hf = _hour_factor(hour)

    cells: dict[tuple[int, int], float] = defaultdict(float)
    labels: dict[tuple[int, int], str] = {}

    def add(lat: float, lng: float, w: float, label: str = "") -> None:
        key = (int(lat * 40), int(lng * 40))  # ~2.5km cells
        cells[key] += w
        if label and key not in labels:
            labels[key] = label

    for h in _SEED_HOTSPOTS:
        add(h["lat"], h["lng"], h["weight"] * hf, h["label"])

    for ride in rides:
        pickup = ride.get("pickup") or {}
        if pickup.get("lat") is not None:
            add(float(pickup["lat"]), float(pickup["lng"]), 3 * hf, "ride-origin")
        dest = ride.get("destination") or {}
        if dest.get("lat") is not None:
            add(float(dest["lat"]), float(dest["lng"]), 2 * hf, "ride-dest")

    heatmap = []
    for (ilat, ilng), w in cells.items():
        lat = ilat / 40 + 0.012
        lng = ilng / 40 + 0.012
        intensity = min(1.0, w / 30)
        heatmap.append(
            {
                "lat": round(lat, 5),
                "lng": round(lng, 5),
                "intensity": round(intensity, 3),
                "weight": round(w, 2),
                "label": labels.get((ilat, ilng), "zone"),
            }
        )
    heatmap.sort(key=lambda x: x["intensity"], reverse=True)

    peak = hour in (8, 9, 17, 18, 19)
    driver_shortage = peak and len(rides) < 3

    return {
        "hour": hour,
        "peakHour": peak,
        "hourFactor": hf,
        "hotspots": heatmap[:24],
        "busyAreas": [h for h in heatmap if h["intensity"] >= 0.55][:8],
        "driverShortageRisk": driver_shortage,
        "passengerHotspots": heatmap[:8],
        "forecast": {
            "nextHourDemand": round(sum(c["weight"] for c in heatmap[:8]) * 1.05, 1),
            "confidence": 0.72 if len(rides) > 2 else 0.55,
        },
    }
