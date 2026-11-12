from __future__ import annotations

import math
from datetime import datetime, timedelta, timezone
from typing import Iterable

EARTH_M = 6_371_000.0


def haversine_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    rlat1, rlat2 = math.radians(lat1), math.radians(lat2)
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(rlat1) * math.cos(rlat2) * math.sin(dlng / 2) ** 2
    )
    return 2 * EARTH_M * math.asin(math.sqrt(a))


def decode_polyline(encoded: str, precision: int = 5) -> list[tuple[float, float]]:
    """Decode Google/OSRM polyline into (lng, lat) pairs for MapLibre."""
    coords: list[tuple[float, float]] = []
    index = 0
    lat = 0
    lng = 0
    factor = 10**precision
    while index < len(encoded):
        for coord_name in ("lat", "lng"):
            result = 0
            shift = 0
            while True:
                b = ord(encoded[index]) - 63
                index += 1
                result |= (b & 0x1F) << shift
                shift += 5
                if b < 0x20:
                    break
            delta = ~(result >> 1) if result & 1 else (result >> 1)
            if coord_name == "lat":
                lat += delta
            else:
                lng += delta
        coords.append((lng / factor, lat / factor))
    return coords


def fallback_line(
    points: Iterable[tuple[float, float]],
) -> tuple[list[list[float]], float, float]:
    """Straight-line fallback when OSRM is down. points are (lat, lng)."""
    pts = list(points)
    if len(pts) < 2:
        return [], 0.0, 0.0
    coords: list[list[float]] = []
    distance = 0.0
    for i, (lat, lng) in enumerate(pts):
        coords.append([lng, lat])
        if i > 0:
            plat, plng = pts[i - 1]
            distance += haversine_m(plat, plng, lat, lng)
    # road factor
    distance *= 1.25
    duration = distance / 8.5  # ~30.6 km/h urban
    return coords, distance, duration


def nearest_on_polyline(
    point_lat: float,
    point_lng: float,
    route_lng_lat: list[list[float]],
) -> tuple[float, float, float, float]:
    """
    Returns nearest_lat, nearest_lng, distance_m, along_route_m
    for a point against a [lng,lat] polyline.
    """
    if not route_lng_lat:
        return point_lat, point_lng, 0.0, 0.0

    best_d = float("inf")
    best = (point_lat, point_lng)
    along = 0.0
    best_along = 0.0
    travelled = 0.0

    for i in range(len(route_lng_lat) - 1):
        a_lng, a_lat = route_lng_lat[i]
        b_lng, b_lat = route_lng_lat[i + 1]
        seg_len = haversine_m(a_lat, a_lng, b_lat, b_lng) or 1e-9

        # project in equirectangular local meters
        ax = (a_lng - point_lng) * math.cos(math.radians(point_lat)) * 111_320
        ay = (a_lat - point_lat) * 110_540
        bx = (b_lng - point_lng) * math.cos(math.radians(point_lat)) * 111_320
        by = (b_lat - point_lat) * 110_540
        # vectors from A
        vx, vy = bx - ax, by - ay
        # point relative to A is -ax,-ay because ax is A-P
        wx, wy = -ax, -ay
        t = max(0.0, min(1.0, (wx * vx + wy * vy) / (vx * vx + vy * vy + 1e-12)))
        n_lng = a_lng + (b_lng - a_lng) * t
        n_lat = a_lat + (b_lat - a_lat) * t
        d = haversine_m(point_lat, point_lng, n_lat, n_lng)
        if d < best_d:
            best_d = d
            best = (n_lat, n_lng)
            best_along = travelled + seg_len * t
        travelled += seg_len

    return best[0], best[1], best_d, best_along


def eta_iso(duration_seconds: float) -> str:
    return (
        datetime.now(timezone.utc) + timedelta(seconds=duration_seconds)
    ).isoformat()
