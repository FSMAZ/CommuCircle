from __future__ import annotations

from typing import Any


def build_recommendations(
    *,
    demand: dict[str, Any],
    surge: dict[str, Any],
    route_plan: dict[str, Any] | None,
    eta: dict[str, Any] | None,
    matches_count: int = 0,
    prefs: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    prefs = prefs or {}
    recs: list[dict[str, Any]] = []

    if demand.get("peakHour"):
        recs.append(
            {
                "id": "leave-earlier",
                "type": "leave_earlier",
                "title": "Leave earlier",
                "detail": "Peak hour detected — departing 15–20 min earlier cuts wait risk.",
                "priority": 90,
            }
        )

    if route_plan and route_plan.get("smartPickup"):
        top = route_plan["smartPickup"][0]
        recs.append(
            {
                "id": "alt-pickup",
                "type": "alternative_pickup",
                "title": "Alternative pickup",
                "detail": f"{top.get('label')} — {top.get('reason')}",
                "priority": 80,
                "payload": top,
            }
        )

    if route_plan and len(route_plan.get("alternatives") or []) > 1:
        alt = route_plan["alternatives"][1]
        recs.append(
            {
                "id": "alt-route",
                "type": "alternative_route",
                "title": "Alternative route",
                "detail": f"{alt.get('label')}: {alt.get('reason')}",
                "priority": 70,
                "payload": alt,
            }
        )

    if matches_count > 0:
        recs.append(
            {
                "id": "share-opportunity",
                "type": "ride_sharing",
                "title": "Ride sharing opportunity",
                "detail": f"{matches_count} corridor-compatible ride(s) available nearby.",
                "priority": 85,
            }
        )

    if surge.get("multiplier", 1) >= 1.2:
        for inc in surge.get("incentives") or []:
            recs.append(
                {
                    "id": f"incentive-{inc.get('type')}",
                    "type": "driver_incentive",
                    "title": inc.get("label") or "Driver incentive",
                    "detail": inc.get("reason") or "",
                    "priority": 75,
                }
            )

    if eta and eta.get("confidence", 1) < 0.65:
        recs.append(
            {
                "id": "eta-uncertainty",
                "type": "eta_caution",
                "title": "Wider arrival window",
                "detail": "ETA confidence is lower — buffer extra time.",
                "priority": 60,
            }
        )

    if prefs.get("ac") == "ac":
        recs.append(
            {
                "id": "pref-ac",
                "type": "personalization",
                "title": "AC preferred",
                "detail": "We'll prioritize AC vehicles based on your history.",
                "priority": 40,
            }
        )

    recs.sort(key=lambda r: r["priority"], reverse=True)
    return recs[:12]
