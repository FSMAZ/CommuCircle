from __future__ import annotations

import time
import uuid
from datetime import datetime, timezone
from threading import Lock
from typing import Any

from ..geo import haversine_m, nearest_on_polyline
from .matching import bearing_deg, match_passenger_to_rides
from .smart_stops import suggest_smart_dropoff, suggest_smart_pickup
from .state import (
    DEFAULT_CORRIDOR_M,
    IDLE_SECONDS,
    LOCATION_HISTORY_LIMIT,
    MAX_GPS_JUMP_M,
    MAX_GPS_SPEED_MPS,
    REQUEST_TTL_SECONDS,
    RequestStatus,
    RideStatus,
)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10]}"


class EngineStore:
    """
    In-memory ride engine for maps-lab.
    Shape mirrors a production service (rides, tracking, requests, events)
    so it can later move to Redis/PostGIS without rewriting clients.
    """

    def __init__(self) -> None:
        self._lock = Lock()
        self.rides: dict[str, dict[str, Any]] = {}
        self.locations: dict[str, dict[str, Any]] = {}  # actorId -> loc
        self.history: dict[str, list[dict[str, Any]]] = {}
        self.requests: dict[str, dict[str, Any]] = {}
        self.events: list[dict[str, Any]] = []
        self.notifications: list[dict[str, Any]] = []

    # ── Rides ──────────────────────────────────────────────────────────

    def upsert_published_ride(self, payload: dict[str, Any]) -> dict[str, Any]:
        ride_id = payload.get("rideId") or _id("ride")
        with self._lock:
            existing = self.rides.get(ride_id, {})
            seats = int(
                (payload.get("details") or {}).get("seatsAvailable")
                or existing.get("remainingSeats")
                or 3
            )
            ride = {
                **existing,
                **payload,
                "rideId": ride_id,
                "status": RideStatus.PUBLISHED.value,
                "remainingSeats": seats,
                "corridorMeters": payload.get("corridorMeters")
                or DEFAULT_CORRIDOR_M,
                "driverId": payload.get("driverId") or "driver-lab",
                "driver": payload.get("driver")
                or {
                    "id": "driver-lab",
                    "name": "CommuCircle Driver",
                    "rating": 4.9,
                    "online": True,
                },
                "passengers": existing.get("passengers") or [],
                "updatedAt": _now_iso(),
                "publishedAt": existing.get("publishedAt")
                or payload.get("publishedAt")
                or _now_iso(),
            }
            self.rides[ride_id] = ride
            self._event("ride_published", {"rideId": ride_id})
            return dict(ride)

    def get_ride(self, ride_id: str) -> dict[str, Any] | None:
        with self._lock:
            r = self.rides.get(ride_id)
            return dict(r) if r else None

    def list_rides(self, limit: int = 50) -> list[dict[str, Any]]:
        with self._lock:
            items = sorted(
                self.rides.values(),
                key=lambda r: r.get("updatedAt") or "",
                reverse=True,
            )
            return [dict(r) for r in items[:limit]]

    def set_status(self, ride_id: str, status: RideStatus) -> dict[str, Any] | None:
        with self._lock:
            ride = self.rides.get(ride_id)
            if not ride:
                return None
            ride["status"] = status.value
            ride["updatedAt"] = _now_iso()
            self._event("ride_status", {"rideId": ride_id, "status": status.value})
            return dict(ride)

    # ── Tracking ───────────────────────────────────────────────────────

    def update_location(
        self,
        *,
        actor_id: str,
        role: str,
        lat: float,
        lng: float,
        ride_id: str | None = None,
        heading: float | None = None,
        accuracy_m: float | None = None,
        ts: float | None = None,
    ) -> dict[str, Any]:
        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            raise ValueError("Invalid GPS coordinates")
        if accuracy_m is not None and accuracy_m > 80:
            raise ValueError("GPS accuracy too low")

        now = ts or time.time()
        with self._lock:
            prev = self.locations.get(actor_id)
            speed = 0.0
            computed_heading = heading

            if prev:
                dt = max(0.05, now - float(prev.get("ts") or now))
                dist = haversine_m(prev["lat"], prev["lng"], lat, lng)
                if dist > MAX_GPS_JUMP_M and dt < 8:
                    raise ValueError("Impossible GPS jump detected")
                speed = dist / dt
                if speed > MAX_GPS_SPEED_MPS:
                    raise ValueError("Implausible GPS speed")
                if computed_heading is None and dist > 1.5:
                    computed_heading = bearing_deg(
                        prev["lat"], prev["lng"], lat, lng
                    )
                idle = dist < 1.2 and (now - float(prev.get("movedAt") or now)) > IDLE_SECONDS
            else:
                idle = False

            moved_at = (
                now
                if not prev or haversine_m(prev["lat"], prev["lng"], lat, lng) >= 1.2
                else float(prev.get("movedAt") or now)
            )

            progress = None
            eta = None
            remaining_m = None
            if ride_id and ride_id in self.rides:
                ride = self.rides[ride_id]
                coords = ride.get("coordinates") or []
                if len(coords) >= 2:
                    _, _, _, along = nearest_on_polyline(lat, lng, coords)
                    total = float(ride.get("distanceMeters") or 1)
                    progress = max(0.0, min(1.0, along / total))
                    remaining_m = max(0.0, total - along)
                    dur = float(ride.get("durationSeconds") or 0)
                    if dur > 0 and total > 0:
                        rem_s = dur * (1 - progress)
                        # traffic delay placeholder (+8% when mid-route)
                        traffic = rem_s * 0.08 * (0.5 + progress)
                        eta = {
                            "remainingSeconds": round(rem_s + traffic, 1),
                            "trafficDelaySeconds": round(traffic, 1),
                            "arrivalIso": datetime.fromtimestamp(
                                time.time() + rem_s + traffic, tz=timezone.utc
                            ).isoformat(),
                        }

            loc = {
                "actorId": actor_id,
                "role": role,
                "lat": lat,
                "lng": lng,
                "heading": computed_heading if computed_heading is not None else 0.0,
                "speedMps": round(speed, 2),
                "accuracyM": accuracy_m,
                "online": True,
                "idle": idle if prev else False,
                "rideId": ride_id,
                "progress": progress,
                "remainingMeters": remaining_m,
                "eta": eta,
                "ts": now,
                "movedAt": moved_at,
                "updatedAt": _now_iso(),
            }
            self.locations[actor_id] = loc
            hist = self.history.setdefault(actor_id, [])
            hist.append(
                {
                    "lat": lat,
                    "lng": lng,
                    "ts": now,
                    "speedMps": loc["speedMps"],
                }
            )
            del hist[:-LOCATION_HISTORY_LIMIT]

            if ride_id and ride_id in self.rides and role == "driver":
                self.rides[ride_id]["driverLocation"] = {
                    "lat": lat,
                    "lng": lng,
                    "heading": loc["heading"],
                    "speedMps": loc["speedMps"],
                    "progress": progress,
                    "eta": eta,
                    "online": True,
                    "idle": loc["idle"],
                }
                self.rides[ride_id]["updatedAt"] = _now_iso()

            return dict(loc)

    def set_online(self, actor_id: str, online: bool) -> dict[str, Any] | None:
        with self._lock:
            loc = self.locations.get(actor_id)
            if not loc:
                return None
            loc["online"] = online
            loc["updatedAt"] = _now_iso()
            return dict(loc)

    def get_location(self, actor_id: str) -> dict[str, Any] | None:
        with self._lock:
            loc = self.locations.get(actor_id)
            return dict(loc) if loc else None

    def list_locations(self, ride_id: str | None = None) -> list[dict[str, Any]]:
        with self._lock:
            items = list(self.locations.values())
            if ride_id:
                items = [i for i in items if i.get("rideId") == ride_id]
            return [dict(i) for i in items]

    # ── Matching ───────────────────────────────────────────────────────

    def search_matches(
        self,
        *,
        pickup: dict[str, float],
        destination: dict[str, float],
        corridor_m: float = DEFAULT_CORRIDOR_M,
        passenger_prefs: dict[str, Any] | None = None,
        passenger_id: str | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            rides = [
                dict(r)
                for r in self.rides.values()
                if r.get("status")
                in (
                    RideStatus.PUBLISHED.value,
                    RideStatus.SEARCHING.value,
                    RideStatus.MATCHED.value,
                    RideStatus.IN_PROGRESS.value,
                )
            ]

        matches = match_passenger_to_rides(
            pickup=pickup,
            destination=destination,
            rides=rides,
            corridor_m=corridor_m,
            passenger_prefs=passenger_prefs,
        )

        # Attach smart stop suggestions for top matches
        for m in matches[:8]:
            ride = next((r for r in rides if r.get("rideId") == m["rideId"]), None)
            coords = (ride or {}).get("coordinates") or []
            m["smartPickup"] = suggest_smart_pickup(
                requested=pickup, route_coords=coords
            )
            m["smartDropoff"] = suggest_smart_dropoff(
                requested=destination, route_coords=coords
            )

        result = {
            "corridorMeters": corridor_m,
            "count": len(matches),
            "matches": matches,
            "passengerId": passenger_id,
            "searchedAt": _now_iso(),
        }
        with self._lock:
            self._event(
                "match_search",
                {"count": len(matches), "corridorMeters": corridor_m},
            )
        return result

    # ── Requests ───────────────────────────────────────────────────────

    def create_request(
        self,
        *,
        ride_id: str,
        passenger: dict[str, Any],
        pickup: dict[str, Any],
        destination: dict[str, Any],
        score: float | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            ride = self.rides.get(ride_id)
            if not ride:
                raise KeyError("Ride not found")
            if int(ride.get("remainingSeats") or 0) < 1:
                raise ValueError("No seats available")

            passenger_id = passenger.get("id") or _id("pax")
            # Prevent duplicate pending requests
            for req in self.requests.values():
                if (
                    req.get("rideId") == ride_id
                    and req.get("passenger", {}).get("id") == passenger_id
                    and req.get("status") == RequestStatus.PENDING.value
                ):
                    raise ValueError("Duplicate ride request")

            req_id = _id("req")
            expires = time.time() + REQUEST_TTL_SECONDS
            req = {
                "requestId": req_id,
                "rideId": ride_id,
                "passenger": {**passenger, "id": passenger_id},
                "pickup": pickup,
                "destination": destination,
                "score": score,
                "status": RequestStatus.PENDING.value,
                "createdAt": _now_iso(),
                "expiresAt": expires,
                "ttlSeconds": REQUEST_TTL_SECONDS,
            }
            self.requests[req_id] = req
            ride["status"] = RideStatus.SEARCHING.value
            self._notify(
                "ride_request",
                {
                    "requestId": req_id,
                    "rideId": ride_id,
                    "passenger": req["passenger"],
                    "pickup": pickup,
                    "destination": destination,
                    "score": score,
                    "ttlSeconds": REQUEST_TTL_SECONDS,
                },
                audience=["driver", ride.get("driverId")],
            )
            self._event("ride_request", {"requestId": req_id, "rideId": ride_id})
            return dict(req)

    def respond_request(
        self, request_id: str, accept: bool
    ) -> dict[str, Any]:
        with self._lock:
            req = self.requests.get(request_id)
            if not req:
                raise KeyError("Request not found")
            if req["status"] != RequestStatus.PENDING.value:
                raise ValueError("Request already resolved")
            if time.time() > float(req["expiresAt"]):
                req["status"] = RequestStatus.EXPIRED.value
                raise ValueError("Request expired")

            ride = self.rides.get(req["rideId"])
            if not ride:
                raise KeyError("Ride not found")

            if accept:
                req["status"] = RequestStatus.ACCEPTED.value
                seats = int(ride.get("remainingSeats") or 0) - 1
                ride["remainingSeats"] = max(0, seats)
                ride["status"] = RideStatus.DRIVER_ACCEPTED.value
                ride.setdefault("passengers", []).append(
                    {
                        **req["passenger"],
                        "pickup": req["pickup"],
                        "destination": req["destination"],
                        "requestId": request_id,
                        "status": "accepted",
                    }
                )
                event = "ride_accepted"
            else:
                req["status"] = RequestStatus.REJECTED.value
                event = "ride_rejected"

            req["resolvedAt"] = _now_iso()
            self._notify(
                event,
                {
                    "requestId": request_id,
                    "rideId": req["rideId"],
                    "status": req["status"],
                },
                audience=["passenger", req["passenger"]["id"]],
            )
            self._event(event, {"requestId": request_id})
            return {"request": dict(req), "ride": dict(ride)}

    def expire_stale_requests(self) -> int:
        n = 0
        with self._lock:
            now = time.time()
            for req in self.requests.values():
                if (
                    req["status"] == RequestStatus.PENDING.value
                    and now > float(req["expiresAt"])
                ):
                    req["status"] = RequestStatus.EXPIRED.value
                    n += 1
        return n

    def list_requests(self, ride_id: str | None = None) -> list[dict[str, Any]]:
        self.expire_stale_requests()
        with self._lock:
            items = list(self.requests.values())
            if ride_id:
                items = [i for i in items if i.get("rideId") == ride_id]
            items.sort(key=lambda r: r.get("createdAt") or "", reverse=True)
            return [dict(i) for i in items]

    # ── Lifecycle helpers ──────────────────────────────────────────────

    def advance_ride(self, ride_id: str, action: str) -> dict[str, Any]:
        mapping = {
            "start_arriving": RideStatus.DRIVER_ARRIVING,
            "pickup_passenger": RideStatus.PASSENGER_PICKED_UP,
            "start_trip": RideStatus.IN_PROGRESS,
            "complete_stop": RideStatus.IN_PROGRESS,
            "end_ride": RideStatus.COMPLETED,
            "cancel": RideStatus.CANCELLED,
        }
        status = mapping.get(action)
        if not status:
            raise ValueError("Unknown action")
        ride = self.set_status(ride_id, status)
        if not ride:
            raise KeyError("Ride not found")
        self._notify(
            "ride_status",
            {"rideId": ride_id, "status": status.value, "action": action},
            audience=["all"],
        )
        return ride

    def live_eta(self, ride_id: str) -> dict[str, Any] | None:
        with self._lock:
            ride = self.rides.get(ride_id)
            if not ride:
                return None
            loc = ride.get("driverLocation") or {}
            eta = loc.get("eta") or {
                "remainingSeconds": ride.get("durationSeconds"),
                "trafficDelaySeconds": 0,
                "arrivalIso": ride.get("etaIso"),
            }
            return {
                "rideId": ride_id,
                "progress": loc.get("progress"),
                "remainingMeters": loc.get("remainingMeters"),
                "speedMps": loc.get("speedMps"),
                "eta": eta,
                "status": ride.get("status"),
            }

    def drain_notifications(self, limit: int = 30) -> list[dict[str, Any]]:
        with self._lock:
            items = self.notifications[-limit:]
            return [dict(i) for i in items]

    def _event(self, kind: str, payload: dict[str, Any]) -> None:
        self.events.append(
            {"id": _id("evt"), "type": kind, "payload": payload, "at": _now_iso()}
        )
        self.events[:] = self.events[-500:]

    def _notify(
        self, kind: str, payload: dict[str, Any], audience: list[str]
    ) -> None:
        self.notifications.append(
            {
                "id": _id("ntf"),
                "type": kind,
                "payload": payload,
                "audience": audience,
                "at": _now_iso(),
            }
        )
        self.notifications[:] = self.notifications[-200:]


engine_store = EngineStore()
