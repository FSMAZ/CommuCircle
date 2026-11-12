from __future__ import annotations

from threading import Lock

_lock = Lock()
_rides: list[dict] = []


def save_ride(payload: dict) -> dict:
    with _lock:
        _rides.insert(0, payload)
        _rides[:] = _rides[:100]
    return {"ok": True, "rideId": payload.get("rideId")}


def list_rides(limit: int = 20) -> list[dict]:
    with _lock:
        return _rides[:limit]
