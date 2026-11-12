from __future__ import annotations

import asyncio
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

from .ai.providers import reset_provider
from .ai.queue import ai_queue
from .ai.router import router as ai_router
from .config import settings
from .db import reverse_geocode, search_places
from .engine.hub import hub
from .engine.router import heartbeat_loop, router as engine_router
from .engine.store import engine_store
from .geo import nearest_on_polyline
from .osrm import osrm_healthy, route_driving
from .rides import list_rides, save_ride
from .schemas import (
    LatLng,
    MatchRequest,
    MatchResponse,
    NearestRequest,
    NearestResponse,
    RouteRequest,
    RouteResponse,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    os.environ.setdefault("AI_PROVIDER", settings.ai_provider)
    reset_provider()
    await ai_queue.start()
    task = asyncio.create_task(heartbeat_loop())
    yield
    task.cancel()
    await ai_queue.stop()
    try:
        await task
    except asyncio.CancelledError:
        pass


app = FastAPI(
    title="CommuCircle Maps API",
    version="0.5.0",
    lifespan=lifespan,
)

origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(engine_router)
app.include_router(ai_router)


@app.get("/health")
async def health():
    osrm = await osrm_healthy()
    return {
        "ok": True,
        "osrm": osrm,
        "engine": True,
        "ai": True,
        "aiProvider": os.getenv("AI_PROVIDER", settings.ai_provider),
        "wsClients": hub.client_count(),
    }


@app.get("/v1/search")
def search(q: str = Query("", min_length=0), limit: int = Query(8, ge=1, le=20)):
    items = search_places(q, limit=limit)
    return {"items": items}


@app.get("/v1/reverse")
def reverse(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
):
    """Exact pin coords + human-readable place name (no coordinate snap)."""
    return reverse_geocode(lat, lng)


@app.post("/v1/route", response_model=RouteResponse)
async def route(body: RouteRequest):
    result = await route_driving(
        (body.pickup.lat, body.pickup.lng),
        (body.destination.lat, body.destination.lng),
        [(s.lat, s.lng) for s in body.stops],
    )
    return result


@app.post("/v1/nearest", response_model=NearestResponse)
def nearest(body: NearestRequest):
    n_lat, n_lng, dist, along = nearest_on_polyline(
        body.point.lat,
        body.point.lng,
        body.route,
    )
    return NearestResponse(
        nearest=LatLng(lat=n_lat, lng=n_lng),
        distanceMeters=dist,
        alongRouteMeters=along,
    )


@app.post("/v1/match", response_model=MatchResponse)
def match(body: MatchRequest):
    n_lat, n_lng, dist, along = nearest_on_polyline(
        body.passenger.lat,
        body.passenger.lng,
        body.route,
    )
    walk_minutes = dist / 80.0  # ~4.8 km/h
    return MatchResponse(
        matched=dist <= body.maxDistanceMeters,
        nearest=LatLng(lat=n_lat, lng=n_lng),
        distanceMeters=dist,
        alongRouteMeters=along,
        walkMinutes=walk_minutes,
    )


@app.post("/v1/rides")
async def create_ride(body: dict):
    """Lab publish — Phase 3 store + Phase 4 engine registration."""
    result = save_ride(body)
    ride = engine_store.upsert_published_ride(body)
    await hub.broadcast("ride_published", {"rideId": ride["rideId"]})
    return {**result, "engine": True}


@app.get("/v1/rides")
def get_rides(limit: int = Query(20, ge=1, le=100)):
    return {"items": list_rides(limit)}
