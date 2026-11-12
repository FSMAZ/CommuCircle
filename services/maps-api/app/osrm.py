from __future__ import annotations

import httpx

from .config import settings
from .geo import decode_polyline, eta_iso, fallback_line


async def osrm_healthy() -> bool:
    try:
        async with httpx.AsyncClient(timeout=2.5) as client:
            r = await client.get(f"{settings.osrm_url}/health")
            # some images don't expose /health — try a tiny route
            if r.status_code < 500:
                return True
    except Exception:
        pass
    try:
        async with httpx.AsyncClient(timeout=2.5) as client:
            r = await client.get(
                f"{settings.osrm_url}/route/v1/driving/67.0011,24.8607;67.0682,24.8055",
                params={"overview": "false"},
            )
            return r.status_code == 200
    except Exception:
        return False


async def route_driving(
    pickup: tuple[float, float],
    destination: tuple[float, float],
    stops: list[tuple[float, float]],
) -> dict:
    """pickup/destination/stops as (lat, lng)."""
    points = [pickup, *stops, destination]
    coords_str = ";".join(f"{lng},{lat}" for lat, lng in points)

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            r = await client.get(
                f"{settings.osrm_url}/route/v1/driving/{coords_str}",
                params={
                    "overview": "full",
                    "geometries": "polyline",
                    "steps": "false",
                },
            )
            r.raise_for_status()
            data = r.json()
            if data.get("code") != "Ok" or not data.get("routes"):
                raise RuntimeError(data.get("message") or "OSRM route failed")
            route = data["routes"][0]
            geometry = decode_polyline(route["geometry"])
            return {
                "coordinates": [[lng, lat] for lng, lat in geometry],
                "distanceMeters": float(route["distance"]),
                "durationSeconds": float(route["duration"]),
                "etaIso": eta_iso(float(route["duration"])),
                "provider": "osrm",
            }
    except Exception:
        coords, distance, duration = fallback_line(points)
        return {
            "coordinates": coords,
            "distanceMeters": distance,
            "durationSeconds": duration,
            "etaIso": eta_iso(duration),
            "provider": "fallback",
        }
