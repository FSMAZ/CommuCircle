from __future__ import annotations

import time

from fastapi import APIRouter, HTTPException, Query

from .decision_engine import decision_engine
from .fraud import fraud_monitor
from .personalization import preference_store
from .providers import get_provider, list_providers, reset_provider
from .queue import ai_queue
from .schemas import (
    AnalyzeRideRequest,
    AssignRequest,
    AsyncJobRequest,
    FraudGpsCheck,
    MultiOptRequest,
    PreferencesUpdate,
    ProviderSwitch,
    RecommendRequest,
    RecalcRequest,
)
from .multi_passenger import optimize_passenger_order
from ..engine.store import engine_store

router = APIRouter(tags=["ai"])


@router.get("/v1/ai/health")
async def ai_health():
    provider = get_provider()
    ph = await provider.health()
    return {
        "ok": True,
        "provider": ph,
        "providers": list_providers(),
        "queueStarted": ai_queue._started,
    }


@router.post("/v1/ai/provider")
async def switch_provider(body: ProviderSwitch):
    import os

    os.environ["AI_PROVIDER"] = body.provider
    reset_provider()
    p = get_provider(body.provider)
    return {"ok": True, "provider": await p.health()}


@router.post("/v1/ai/analyze")
async def analyze(body: AnalyzeRideRequest):
    try:
        return await decision_engine.analyze_ride(body.rideId)
    except KeyError:
        raise HTTPException(404, "Ride not found") from None


@router.post("/v1/ai/recalculate")
async def recalculate(body: RecalcRequest):
    try:
        return await decision_engine.recalculate(body.rideId, reason=body.reason)
    except KeyError:
        raise HTTPException(404, "Ride not found") from None


@router.get("/v1/ai/insights")
async def insights():
    return await decision_engine.insights_dashboard()


@router.post("/v1/ai/assign")
async def assign(body: AssignRequest):
    return await decision_engine.smart_assign(
        body.pickup, body.destination, body.corridorMeters
    )


@router.post("/v1/ai/multi-passenger")
async def multi_passenger(body: MultiOptRequest):
    ride = engine_store.get_ride(body.rideId)
    if not ride:
        raise HTTPException(404, "Ride not found")
    loc = ride.get("driverLocation") or ride.get("pickup") or {"lat": 0, "lng": 0}
    passengers = body.passengers or ride.get("passengers") or []
    result = optimize_passenger_order(
        route_coords=ride.get("coordinates") or [],
        driver={"lat": float(loc.get("lat") or 0), "lng": float(loc.get("lng") or 0)},
        passengers=passengers,
    )
    return {"rideId": body.rideId, **result}


@router.post("/v1/ai/recommend")
async def recommend(body: RecommendRequest):
    return await decision_engine.recommend_for_user(body.userId, body.rideId)


@router.get("/v1/ai/preferences/{user_id}")
def get_prefs(user_id: str):
    return preference_store.get(user_id)


@router.post("/v1/ai/preferences")
def update_prefs(body: PreferencesUpdate):
    return preference_store.update(body.userId, body.patch)


@router.post("/v1/ai/fraud/gps")
def fraud_gps(body: FraudGpsCheck):
    findings = fraud_monitor.check_gps(
        actor_id=body.actorId,
        prev=body.prev,
        lat=body.lat,
        lng=body.lng,
        ts=body.ts or time.time(),
        accuracy_m=body.accuracyM,
    )
    return {"findings": findings, "alerts": fraud_monitor.list_alerts(10)}


@router.get("/v1/ai/fraud/alerts")
def fraud_alerts(limit: int = Query(40, ge=1, le=100)):
    return {"items": fraud_monitor.list_alerts(limit)}


@router.post("/v1/ai/jobs")
async def enqueue_job(body: AsyncJobRequest):
    if body.kind == "insights":

        async def fn():
            return await decision_engine.insights_dashboard()

    elif body.kind == "analyze":
        if not body.rideId:
            raise HTTPException(400, "rideId required")
        ride_id = body.rideId

        async def fn():
            return await decision_engine.analyze_ride(ride_id)

    else:
        raise HTTPException(400, "Unknown job kind")

    job = await ai_queue.enqueue(body.kind, fn)
    return {"jobId": job.id, "status": job.status}


@router.get("/v1/ai/jobs/{job_id}")
def get_job(job_id: str):
    job = ai_queue.get(job_id)
    if not job:
        raise HTTPException(404, "Job not found")
    return {
        "jobId": job.id,
        "kind": job.kind,
        "status": job.status,
        "result": job.result,
        "error": job.error,
    }
