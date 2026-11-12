from __future__ import annotations

from collections import defaultdict
from typing import Any

from ..geo import haversine_m

MAX_SPEED_MPS = 55
MAX_JUMP_M = 2500


class FraudMonitor:
    def __init__(self) -> None:
        self._cancels: dict[str, int] = defaultdict(int)
        self._requests: dict[str, list[float]] = defaultdict(list)
        self._alerts: list[dict[str, Any]] = []

    def note_cancel(self, actor_id: str) -> None:
        self._cancels[actor_id] += 1
        if self._cancels[actor_id] >= 4:
            self._alert(
                "repeated_cancellations",
                f"Actor {actor_id} cancelled {self._cancels[actor_id]} times",
                severity="medium",
                actor_id=actor_id,
            )

    def note_request(self, actor_id: str, ts: float) -> None:
        q = self._requests[actor_id]
        q.append(ts)
        self._requests[actor_id] = [t for t in q if ts - t < 60]
        if len(self._requests[actor_id]) >= 8:
            self._alert(
                "spam_requests",
                f"Actor {actor_id} sent {len(self._requests[actor_id])} requests/min",
                severity="high",
                actor_id=actor_id,
            )

    def check_gps(
        self,
        *,
        actor_id: str,
        prev: dict[str, Any] | None,
        lat: float,
        lng: float,
        ts: float,
        accuracy_m: float | None = None,
    ) -> list[dict[str, Any]]:
        findings: list[dict[str, Any]] = []
        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            findings.append(self._make("invalid_gps", "Coordinates out of range", "high", actor_id))
        if accuracy_m is not None and accuracy_m > 80:
            findings.append(
                self._make("low_accuracy", "GPS accuracy too low", "low", actor_id)
            )
        if prev:
            dt = max(0.05, ts - float(prev.get("ts") or ts))
            dist = haversine_m(prev["lat"], prev["lng"], lat, lng)
            speed = dist / dt
            if dist > MAX_JUMP_M and dt < 8:
                findings.append(
                    self._make("fake_gps_jump", "Impossible GPS jump", "high", actor_id)
                )
            if speed > MAX_SPEED_MPS:
                findings.append(
                    self._make(
                        "impossible_speed",
                        f"Speed {speed:.1f} m/s exceeds limit",
                        "high",
                        actor_id,
                    )
                )
        for f in findings:
            self._alerts.append(f)
        self._alerts[:] = self._alerts[-200:]
        return findings

    def check_duplicate_accounts(
        self, fingerprints: list[str]
    ) -> dict[str, Any] | None:
        seen: dict[str, int] = defaultdict(int)
        for fp in fingerprints:
            seen[fp] += 1
        dupes = {k: v for k, v in seen.items() if v > 1}
        if not dupes:
            return None
        alert = self._make(
            "duplicate_accounts",
            f"Duplicate device fingerprints: {list(dupes)[:3]}",
            "medium",
            "system",
        )
        self._alerts.append(alert)
        return alert

    def list_alerts(self, limit: int = 40) -> list[dict[str, Any]]:
        return list(reversed(self._alerts[-limit:]))

    def _alert(
        self, kind: str, message: str, severity: str, actor_id: str
    ) -> dict[str, Any]:
        a = self._make(kind, message, severity, actor_id)
        self._alerts.append(a)
        self._alerts[:] = self._alerts[-200:]
        return a

    @staticmethod
    def _make(
        kind: str, message: str, severity: str, actor_id: str
    ) -> dict[str, Any]:
        from datetime import datetime, timezone

        return {
            "type": kind,
            "message": message,
            "severity": severity,
            "actorId": actor_id,
            "audience": "admin",
            "at": datetime.now(timezone.utc).isoformat(),
        }


fraud_monitor = FraudMonitor()
