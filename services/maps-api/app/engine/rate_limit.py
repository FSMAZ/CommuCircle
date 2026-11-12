from __future__ import annotations

import time
from collections import defaultdict, deque
from threading import Lock


class RateLimiter:
    """Simple sliding-window rate limiter (per-key)."""

    def __init__(self, max_calls: int, window_seconds: float) -> None:
        self.max_calls = max_calls
        self.window = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        with self._lock:
            q = self._hits[key]
            while q and now - q[0] > self.window:
                q.popleft()
            if len(q) >= self.max_calls:
                return False
            q.append(now)
            return True


# Tracking upserts: 5/sec per driver
tracking_limiter = RateLimiter(5, 1.0)
# Match search: 10/min per passenger
match_limiter = RateLimiter(10, 60.0)
# Ride requests: 6/min per passenger
request_limiter = RateLimiter(6, 60.0)
