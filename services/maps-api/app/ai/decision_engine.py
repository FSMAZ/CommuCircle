from __future__ import annotations

import time
from typing import Any

from ..engine.store import engine_store
from .assignment import assign_best_driver
from .cache import ai_cache
from .demand import predict_demand
from .eta import predict_eta
from .fraud import fraud_monitor
from .multi_passenger import optimize_passenger_order
from .personalization import preference_store
from .providers import get_provider
from .recommendations import build_recommendations
from .routing import optimize_route_plan, progress_on_route
from .safety import assess_safety
from .surge import compute_surge


class AIDecisionEngine:
    """
    Continuous ride analysis façade.
    All vendor-specific LLM calls go through AIProvider.
    """

    async def analyze_ride(self, ride_id: str) -> dict[str, Any]:
        cache_key = ai_cache.key("analyze", {"rideId": ride_id, "t": int(time.time() // 15)})
        cached = ai_cache.get(cache_key)
        if cached:
            return cached

        ride = engine_store.get_ride(ride_id)
        if not ride:
            raise KeyError("Ride not found")

        coords = ride.get("coordinates") or []
        pickup = ride.get("pickup") or {}
        destination = ride.get("destination") or {}
        passengers = ride.get("passengers") or []
        stops = ride.get("stops") or []
        loc = ride.get("driverLocation") or {}

        route_plan = optimize_route_plan(
            pickup={"lat": float(pickup.get("lat") or 0), "lng": float(pickup.get("lng") or 0)},
            destination={
                "lat": float(destination.get("lat") or 0),
                "lng": float(destination.get("lng") or 0),
            },
            route_coords=coords,
            distance_m=float(ride.get("distanceMeters") or 0),
            duration_s=float(ride.get("durationSeconds") or 0),
            passengers=passengers,
            stops=stops,
            prefs=ride.get("details") or {},
        )

        multi = optimize_passenger_order(
            route_coords=coords,
            driver={
                "lat": float(loc.get("lat") or pickup.get("lat") or 0),
                "lng": float(loc.get("lng") or pickup.get("lng") or 0),
            },
            passengers=[
                {
                    "id": p.get("id") or f"p{i}",
                    "pickup": p.get("pickup") or pickup,
                    "destination": p.get("destination") or destination,
                }
                for i, p in enumerate(passengers)
            ]
            or (
                [
                    {
                        "id": "primary",
                        "pickup": pickup,
                        "destination": destination,
                    }
                ]
                if pickup.get("lat")
                else []
            ),
        )

        progress = {"progress": loc.get("progress") or 0, "remainingMeters": loc.get("remainingMeters") or ride.get("distanceMeters") or 0, "offRouteMeters": 0}
        if loc.get("lat") is not None and coords:
            progress = progress_on_route(
                loc["lat"],
                loc["lng"],
                coords,
                float(ride.get("distanceMeters") or 1),
            )

        eta = predict_eta(
            remaining_meters=float(progress.get("remainingMeters") or 0),
            base_duration_seconds=float(ride.get("durationSeconds") or 0),
            progress=float(progress.get("progress") or 0),
            off_route_meters=float(progress.get("offRouteMeters") or 0),
        )

        safety = assess_safety(
            ride=ride,
            driver_location=loc,
            last_move_ts=loc.get("movedAt") or loc.get("ts"),
        )

        provider = get_provider()
        narrative = await provider.complete(
            f"Summarize ride optimization for {ride_id}: "
            f"efficiency={route_plan['efficiency']}, multi={multi.get('score')}, "
            f"eta_confidence={eta['confidence']}, safety_alerts={len(safety['alerts'])}"
        )

        result = {
            "rideId": ride_id,
            "provider": provider.name,
            "route": route_plan,
            "multiPassenger": multi,
            "eta": eta,
            "progress": progress,
            "safety": safety,
            "status": ride.get("status"),
            "narrative": narrative,
            "analyzedAt": time.time(),
        }
        ai_cache.set(cache_key, result, ttl=12)
        return result

    async def insights_dashboard(self) -> dict[str, Any]:
        rides = engine_store.list_rides(100)
        locations = engine_store.list_locations()
        demand = predict_demand(rides)
        active_drivers = len(
            [l for l in locations if l.get("role") == "driver" and l.get("online")]
        ) or max(1, len([r for r in rides if r.get("status") not in ("completed", "cancelled")]))
        waiting = len(engine_store.list_requests())
        surge = compute_surge(
            demand=demand,
            active_drivers=active_drivers,
            waiting_passengers=waiting,
        )

        active_rides = [
            r
            for r in rides
            if r.get("status")
            not in ("completed", "cancelled", "draft")
        ]
        completed = [r for r in rides if r.get("status") == "completed"]
        avg_occupancy = 0.0
        if active_rides:
            occ = []
            for r in active_rides:
                seats = float((r.get("details") or {}).get("seatsAvailable") or 3)
                taken = seats - float(r.get("remainingSeats") or seats)
                occ.append(max(0, taken) / max(1, seats))
            avg_occupancy = sum(occ) / len(occ)

        avg_eta = 0.0
        etas = [
            float((r.get("driverLocation") or {}).get("eta", {}).get("remainingSeconds") or 0)
            for r in active_rides
        ]
        etas = [e for e in etas if e > 0]
        if etas:
            avg_eta = sum(etas) / len(etas)

        revenue = 0.0
        for r in rides:
            price = (r.get("details") or {}).get("pricePkr")
            if price:
                revenue += float(price)

        provider = get_provider()
        narrative = await provider.complete(
            f"Network insights: rides={len(rides)} active={len(active_rides)} "
            f"surge={surge['multiplier']} peak={demand.get('peakHour')}"
        )

        fraud_alerts = fraud_monitor.list_alerts(20)

        return {
            "provider": provider.name,
            "liveDrivers": active_drivers,
            "activeRides": len(active_rides),
            "totalRides": len(rides),
            "completedRides": len(completed),
            "demand": demand,
            "surge": surge,
            "heatmap": demand.get("hotspots") or [],
            "avgEtaSeconds": round(avg_eta, 1),
            "avgOccupancy": round(avg_occupancy, 3),
            "revenuePkr": round(revenue, 0),
            "routeEfficiency": round(
                sum(
                    float(
                        optimize_route_plan(
                            pickup=r.get("pickup") or {"lat": 0, "lng": 0},
                            destination=r.get("destination") or {"lat": 0, "lng": 0},
                            route_coords=r.get("coordinates") or [],
                            distance_m=float(r.get("distanceMeters") or 0),
                            duration_s=float(r.get("durationSeconds") or 0),
                        )["efficiency"]["efficiencyScore"]
                    )
                    for r in active_rides[:12]
                )
                / max(1, min(12, len(active_rides))),
                1,
            )
            if active_rides
            else 0,
            "driverPerformance": [
                {
                    "driverId": r.get("driverId"),
                    "rating": (r.get("driver") or {}).get("rating"),
                    "rideId": r.get("rideId"),
                    "status": r.get("status"),
                    "remainingSeats": r.get("remainingSeats"),
                }
                for r in active_rides[:20]
            ],
            "passengerActivity": waiting,
            "fraudAlerts": fraud_alerts,
            "narrative": narrative,
            "generatedAt": time.time(),
        }

    async def smart_assign(
        self,
        pickup: dict[str, float],
        destination: dict[str, float],
        corridor_m: float = 500,
    ) -> dict[str, Any]:
        rides = engine_store.list_rides(50)
        drivers = [
            {
                "id": r.get("driverId"),
                "rating": (r.get("driver") or {}).get("rating", 4.8),
                "historicalAcceptanceRate": 0.86,
                "location": r.get("driverLocation"),
            }
            for r in rides
        ]
        result = assign_best_driver(
            drivers=drivers,
            rides=rides,
            pickup=pickup,
            destination=destination,
            corridor_m=corridor_m,
        )
        provider = get_provider()
        ranked = await provider.rank(
            [
                {**c, "score": c["aiScore"]}
                for c in result.get("candidates") or []
            ],
            context={"pickup": pickup, "destination": destination},
        )
        result["candidates"] = ranked
        result["best"] = ranked[0] if ranked else result.get("best")
        result["provider"] = provider.name
        return result

    async def recommend_for_user(
        self,
        user_id: str,
        ride_id: str | None = None,
    ) -> dict[str, Any]:
        prefs = preference_store.get(user_id)
        rides = engine_store.list_rides(40)
        demand = predict_demand(rides)
        surge = compute_surge(
            demand=demand,
            active_drivers=max(1, len(engine_store.list_locations())),
            waiting_passengers=len(engine_store.list_requests()),
        )
        route_plan = None
        eta = None
        if ride_id:
            analysis = await self.analyze_ride(ride_id)
            route_plan = analysis.get("route")
            eta = analysis.get("eta")

        recs = build_recommendations(
            demand=demand,
            surge=surge,
            route_plan=route_plan,
            eta=eta,
            matches_count=len(rides),
            prefs=prefs,
        )
        provider = get_provider()
        blurb = await provider.complete(
            f"Personalize tips for user {user_id} prefs={prefs} top={recs[:2]}"
        )
        return {
            "userId": user_id,
            "preferences": prefs,
            "recommendations": recs,
            "narrative": blurb,
            "provider": provider.name,
        }

    async def recalculate(
        self,
        ride_id: str,
        *,
        reason: str = "update",
    ) -> dict[str, Any]:
        """Dynamic recalc when passengers/stops change."""
        analysis = await self.analyze_ride(ride_id)
        analysis["recalcReason"] = reason
        analysis["recalculated"] = True
        return analysis


decision_engine = AIDecisionEngine()
