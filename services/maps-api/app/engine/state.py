from __future__ import annotations

from enum import Enum


class RideStatus(str, Enum):
    DRAFT = "draft"
    PUBLISHED = "published"
    SEARCHING = "searching"
    MATCHED = "matched"
    DRIVER_ACCEPTED = "driver_accepted"
    PASSENGER_ACCEPTED = "passenger_accepted"
    DRIVER_ARRIVING = "driver_arriving"
    PASSENGER_PICKED_UP = "passenger_picked_up"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class RequestStatus(str, Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    EXPIRED = "expired"
    CANCELLED = "cancelled"


CORRIDOR_PRESETS_M = (250, 500, 750, 1000)
DEFAULT_CORRIDOR_M = 500
IDLE_SECONDS = 90
MAX_GPS_SPEED_MPS = 55.0  # ~198 km/h hard cap for spoof rejection
MAX_GPS_JUMP_M = 2_500
REQUEST_TTL_SECONDS = 45
LOCATION_HISTORY_LIMIT = 120
