from __future__ import annotations

import asyncio
import json
from typing import Any

from fastapi import APIRouter, HTTPException, Query, WebSocket, WebSocketDisconnect

from .hub import hub
from .rate_limit import match_limiter, request_limiter, tracking_limiter
from .schemas import (
    LocationUpdate,
    MatchSearchRequest,
    OnlineStatus,
    RequestRespond,
    RideAction,
    RideRequestCreate,
    SmartStopsRequest,
)
from .smart_stops import suggest_smart_dropoff, suggest_smart_pickup
from .state import CORRIDOR_PRESETS_M, DEFAULT_CORRIDOR_M
from .store import engine_store

router = APIRouter(tags=["engine"])


def _http_err(exc: Exception, code: int = 400) -> HTTPException:
    return HTTPException(status_code=code, detail=str(exc))


@router.get("/v1/engine/health")
async def engine_health():
    return {
        "ok": True,
        "rides": len(engine_store.list_rides(100)),
        "wsClients": hub.client_count(),
        "corridorPresets": list(CORRIDOR_PRESETS_M),
        "defaultCorridorMeters": DEFAULT_CORRIDOR_M,
    }


@router.post("/v1/engine/rides")
async def engine_publish_ride(body: dict[str, Any]):
    ride = engine_store.upsert_published_ride(body)
    await hub.broadcast("ride_published", {"rideId": ride["rideId"], "ride": ride})
    return {"ok": True, "ride": ride}


@router.get("/v1/engine/rides")
def engine_list_rides(limit: int = Query(40, ge=1, le=100)):
    return {"items": engine_store.list_rides(limit)}


@router.get("/v1/engine/rides/{ride_id}")
def engine_get_ride(ride_id: str):
    ride = engine_store.get_ride(ride_id)
    if not ride:
        raise HTTPException(404, "Ride not found")
    return ride


@router.post("/v1/engine/rides/{ride_id}/action")
async def engine_ride_action(ride_id: str, body: RideAction):
    try:
        ride = engine_store.advance_ride(ride_id, body.action)
    except KeyError:
        raise HTTPException(404, "Ride not found") from None
    except ValueError as e:
        raise _http_err(e) from e
    await hub.broadcast(
        "ride_status",
        {"rideId": ride_id, "status": ride["status"], "action": body.action},
    )
    return {"ok": True, "ride": ride}


@router.get("/v1/engine/rides/{ride_id}/eta")
def engine_live_eta(ride_id: str):
    eta = engine_store.live_eta(ride_id)
    if not eta:
        raise HTTPException(404, "Ride not found")
    return eta


@router.post("/v1/engine/tracking")
async def engine_tracking(body: LocationUpdate):
    if not tracking_limiter.allow(body.actorId):
        raise HTTPException(429, "Tracking rate limit exceeded")
    try:
        loc = engine_store.update_location(
            actor_id=body.actorId,
            role=body.role,
            lat=body.lat,
            lng=body.lng,
            ride_id=body.rideId,
            heading=body.heading,
            accuracy_m=body.accuracyM,
            ts=body.ts,
        )
    except ValueError as e:
        raise _http_err(e) from e

    await hub.broadcast("location", loc)
    if loc.get("eta"):
        await hub.broadcast(
            "eta_changed",
            {"rideId": body.rideId, "eta": loc["eta"], "actorId": body.actorId},
        )
    return loc


@router.post("/v1/engine/tracking/online")
async def engine_online(body: OnlineStatus):
    loc = engine_store.set_online(body.actorId, body.online)
    if not loc:
        # create stub offline/online presence
        loc = {
            "actorId": body.actorId,
            "online": body.online,
            "lat": 0,
            "lng": 0,
        }
    await hub.broadcast("presence", {"actorId": body.actorId, "online": body.online})
    return {"ok": True, "location": loc}


@router.get("/v1/engine/tracking")
def engine_list_tracking(rideId: str | None = None):
    return {"items": engine_store.list_locations(rideId)}


@router.post("/v1/engine/match")
async def engine_match(body: MatchSearchRequest):
    key = body.passengerId or f"{body.pickup.get('lat')}:{body.pickup.get('lng')}"
    if not match_limiter.allow(str(key)):
        raise HTTPException(429, "Match search rate limit exceeded")

    corridor = body.corridorMeters
    if corridor not in CORRIDOR_PRESETS_M:
        # allow exact presets only for predictability
        corridor = min(CORRIDOR_PRESETS_M, key=lambda c: abs(c - corridor))

    result = engine_store.search_matches(
        pickup=body.pickup,
        destination=body.destination,
        corridor_m=float(corridor),
        passenger_prefs=body.preferences,
        passenger_id=body.passengerId,
    )
    await hub.broadcast(
        "match_results",
        {"count": result["count"], "passengerId": body.passengerId},
    )
    return result


@router.post("/v1/engine/smart-stops")
def engine_smart_stops(body: SmartStopsRequest):
    if body.kind == "dropoff":
        items = suggest_smart_dropoff(
            requested=body.point, route_coords=body.route
        )
    else:
        items = suggest_smart_pickup(
            requested=body.point, route_coords=body.route
        )
    return {"items": items}


@router.post("/v1/engine/requests")
async def engine_create_request(body: RideRequestCreate):
    pax_id = (body.passenger or {}).get("id") or "anonymous"
    if not request_limiter.allow(str(pax_id)):
        raise HTTPException(429, "Request rate limit exceeded")
    try:
        req = engine_store.create_request(
            ride_id=body.rideId,
            passenger=body.passenger,
            pickup=body.pickup,
            destination=body.destination,
            score=body.score,
        )
    except KeyError:
        raise HTTPException(404, "Ride not found") from None
    except ValueError as e:
        raise _http_err(e) from e

    await hub.broadcast("ride_request", req)
    return {"ok": True, "request": req}


@router.get("/v1/engine/requests")
def engine_list_requests(rideId: str | None = None):
    return {"items": engine_store.list_requests(rideId)}


@router.post("/v1/engine/requests/{request_id}/respond")
async def engine_respond(request_id: str, body: RequestRespond):
    try:
        result = engine_store.respond_request(request_id, body.accept)
    except KeyError:
        raise HTTPException(404, "Request not found") from None
    except ValueError as e:
        raise _http_err(e) from e

    event = "ride_accepted" if body.accept else "ride_rejected"
    await hub.broadcast(event, result)
    return {"ok": True, **result}


@router.get("/v1/engine/notifications")
def engine_notifications(limit: int = Query(30, ge=1, le=100)):
    return {"items": engine_store.drain_notifications(limit)}


@router.websocket("/v1/ws/tracking")
async def ws_tracking(ws: WebSocket):
    await hub.connect(ws)
    try:
        await ws.send_text(
            json.dumps(
                {
                    "event": "connected",
                    "payload": {
                        "ok": True,
                        "message": "CommuCircle live tracking channel",
                    },
                }
            )
        )
        while True:
            # Client may send location pings as JSON text
            raw = await ws.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                continue
            event = msg.get("event")
            payload = msg.get("payload") or {}
            if event == "location":
                try:
                    body = LocationUpdate.model_validate(payload)
                    if not tracking_limiter.allow(body.actorId):
                        await ws.send_text(
                            json.dumps(
                                {
                                    "event": "error",
                                    "payload": {"message": "rate_limited"},
                                }
                            )
                        )
                        continue
                    loc = engine_store.update_location(
                        actor_id=body.actorId,
                        role=body.role,
                        lat=body.lat,
                        lng=body.lng,
                        ride_id=body.rideId,
                        heading=body.heading,
                        accuracy_m=body.accuracyM,
                        ts=body.ts,
                    )
                    await hub.broadcast("location", loc)
                except Exception as e:
                    await ws.send_text(
                        json.dumps(
                            {"event": "error", "payload": {"message": str(e)}}
                        )
                    )
            elif event == "ping":
                await ws.send_text(json.dumps({"event": "pong", "payload": {}}))
            elif event == "subscribe":
                await ws.send_text(
                    json.dumps(
                        {
                            "event": "subscribed",
                            "payload": payload,
                        }
                    )
                )
    except WebSocketDisconnect:
        await hub.disconnect(ws)
    except Exception:
        await hub.disconnect(ws)


async def heartbeat_loop() -> None:
    """Expire stale requests and broadcast soft presence ticks."""
    while True:
        await asyncio.sleep(5)
        n = engine_store.expire_stale_requests()
        if n:
            await hub.broadcast("requests_expired", {"count": n})
