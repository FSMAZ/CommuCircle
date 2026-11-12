from __future__ import annotations

from typing import Any

from ..geo import haversine_m, nearest_on_polyline


# Curated Pakistan-oriented safe-stop hints near common corridors (lab).
LANDMARKS: list[dict[str, Any]] = [
    {
        "id": "khi-clifton-bridge",
        "label": "Clifton Bridge approach",
        "kind": "landmark",
        "lat": 24.8138,
        "lng": 67.0305,
        "safety": 0.92,
    },
    {
        "id": "khi-dha-khayaban",
        "label": "Khayaban-e-Ittehad parking bay",
        "kind": "parking",
        "lat": 24.8072,
        "lng": 67.0701,
        "safety": 0.95,
    },
    {
        "id": "khi-gulshan-chowrangi",
        "label": "Gulshan Chowrangi bus stop",
        "kind": "bus_stop",
        "lat": 24.9212,
        "lng": 67.0915,
        "safety": 0.88,
    },
    {
        "id": "khi-airport-road",
        "label": "Airport Road main carriageway",
        "kind": "main_road",
        "lat": 24.9005,
        "lng": 67.1502,
        "safety": 0.9,
    },
    {
        "id": "lhr-mm-alam",
        "label": "MM Alam Road curb bay",
        "kind": "parking",
        "lat": 31.5204,
        "lng": 74.3487,
        "safety": 0.93,
    },
    {
        "id": "isb-blue-f7",
        "label": "Blue Area F-7 signal",
        "kind": "main_road",
        "lat": 33.7158,
        "lng": 73.0695,
        "safety": 0.91,
    },
]


KIND_PRIORITY = {
    "parking": 1.0,
    "bus_stop": 0.95,
    "main_road": 0.9,
    "landmark": 0.85,
    "road": 0.8,
}


def suggest_smart_pickup(
    *,
    requested: dict[str, float],
    route_coords: list[list[float]],
    max_walk_m: float = 350,
) -> list[dict[str, Any]]:
    """Suggest optimal pickup: route projection + nearby safe landmarks."""
    n_lat, n_lng, dist, along = nearest_on_polyline(
        requested["lat"], requested["lng"], route_coords
    )
    suggestions: list[dict[str, Any]] = [
        {
            "id": "route-nearest",
            "label": "Nearest safe road on route",
            "kind": "road",
            "lat": n_lat,
            "lng": n_lng,
            "walkMeters": round(dist, 1),
            "alongRouteMeters": round(along, 1),
            "score": round(max(0, 100 - dist / 4), 1),
            "reason": "Snapped to driving corridor to reduce detour",
        }
    ]

    for lm in LANDMARKS:
        d_req = haversine_m(
            requested["lat"], requested["lng"], lm["lat"], lm["lng"]
        )
        if d_req > max_walk_m * 1.6:
            continue
        nn_lat, nn_lng, d_route, along_lm = nearest_on_polyline(
            lm["lat"], lm["lng"], route_coords
        )
        if d_route > 180:
            continue
        kind_w = KIND_PRIORITY.get(lm["kind"], 0.8)
        score = (
            (1 - min(d_req, max_walk_m) / max_walk_m) * 40
            + lm["safety"] * 35
            + kind_w * 25
        )
        suggestions.append(
            {
                "id": lm["id"],
                "label": lm["label"],
                "kind": lm["kind"],
                "lat": lm["lat"],
                "lng": lm["lng"],
                "routeSnap": {"lat": nn_lat, "lng": nn_lng},
                "walkMeters": round(d_req, 1),
                "alongRouteMeters": round(along_lm, 1),
                "score": round(score, 1),
                "reason": f"Near {lm['kind'].replace('_', ' ')} · high safety",
            }
        )

    suggestions.sort(key=lambda s: s["score"], reverse=True)
    return suggestions[:5]


def suggest_smart_dropoff(
    *,
    requested: dict[str, float],
    route_coords: list[list[float]],
    max_walk_m: float = 400,
) -> list[dict[str, Any]]:
    """Suggest drop-offs balancing walk, safety, and accessibility."""
    n_lat, n_lng, dist, along = nearest_on_polyline(
        requested["lat"], requested["lng"], route_coords
    )
    # Traffic delay placeholder factor (lab): slight preference for earlier along-route
    traffic_penalty = min(12.0, along / 5000)

    suggestions: list[dict[str, Any]] = [
        {
            "id": "route-nearest-drop",
            "label": "Accessible roadside drop",
            "kind": "road",
            "lat": n_lat,
            "lng": n_lng,
            "walkMeters": round(dist, 1),
            "alongRouteMeters": round(along, 1),
            "score": round(max(0, 100 - dist / 4 - traffic_penalty), 1),
            "reason": "Short walk · respects road restrictions placeholder",
            "trafficDelaySeconds": round(traffic_penalty * 8, 1),
        }
    ]

    for lm in LANDMARKS:
        d_req = haversine_m(
            requested["lat"], requested["lng"], lm["lat"], lm["lng"]
        )
        if d_req > max_walk_m * 1.5:
            continue
        _, _, d_route, along_lm = nearest_on_polyline(
            lm["lat"], lm["lng"], route_coords
        )
        if d_route > 200:
            continue
        accessibility = 1.0 if lm["kind"] in ("parking", "bus_stop") else 0.85
        score = (
            (1 - min(d_req, max_walk_m) / max_walk_m) * 35
            + lm["safety"] * 30
            + accessibility * 25
            - traffic_penalty
        )
        suggestions.append(
            {
                "id": f"drop-{lm['id']}",
                "label": lm["label"],
                "kind": lm["kind"],
                "lat": lm["lat"],
                "lng": lm["lng"],
                "walkMeters": round(d_req, 1),
                "alongRouteMeters": round(along_lm, 1),
                "score": round(max(0, score), 1),
                "reason": "Safe · walkable · accessible curb",
                "trafficDelaySeconds": round(traffic_penalty * 6, 1),
            }
        )

    suggestions.sort(key=lambda s: s["score"], reverse=True)
    return suggestions[:5]
