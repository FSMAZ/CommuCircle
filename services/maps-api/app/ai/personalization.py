from __future__ import annotations

from threading import Lock
from typing import Any


class PreferenceStore:
    def __init__(self) -> None:
        self._lock = Lock()
        self._prefs: dict[str, dict[str, Any]] = {}

    def get(self, user_id: str) -> dict[str, Any]:
        with self._lock:
            return dict(
                self._prefs.get(
                    user_id,
                    {
                        "userId": user_id,
                        "preferredPickup": None,
                        "preferredSeat": "any",
                        "preferredRideTime": None,
                        "preferredDriverGender": "any",
                        "ac": "ac",
                        "music": "any",
                        "conversation": "ok",
                        "favoriteLocations": [],
                    },
                )
            )

    def update(self, user_id: str, patch: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            cur = self.get(user_id)
            # merge favorites uniquely
            favs = list(cur.get("favoriteLocations") or [])
            for f in patch.get("favoriteLocations") or []:
                if f not in favs:
                    favs.append(f)
            cur.update({k: v for k, v in patch.items() if k != "favoriteLocations"})
            if "favoriteLocations" in patch:
                cur["favoriteLocations"] = favs[:20]
            cur["userId"] = user_id
            self._prefs[user_id] = cur
            return dict(cur)

    def learn_from_ride(self, user_id: str, ride_details: dict[str, Any]) -> dict[str, Any]:
        patch: dict[str, Any] = {}
        if ride_details.get("ac"):
            patch["ac"] = ride_details["ac"]
        if ride_details.get("music"):
            patch["music"] = ride_details["music"]
        pickup = ride_details.get("pickup")
        if pickup:
            patch["preferredPickup"] = pickup
            patch["favoriteLocations"] = [pickup]
        return self.update(user_id, patch)


preference_store = PreferenceStore()
