from __future__ import annotations

import hashlib
import json
import time
from threading import Lock
from typing import Any


class TTLCache:
    def __init__(self, default_ttl: float = 30.0, max_items: int = 512) -> None:
        self.default_ttl = default_ttl
        self.max_items = max_items
        self._data: dict[str, tuple[float, Any]] = {}
        self._lock = Lock()

    @staticmethod
    def key(prefix: str, payload: Any) -> str:
        raw = json.dumps(payload, sort_keys=True, default=str)
        digest = hashlib.sha1(raw.encode()).hexdigest()[:16]
        return f"{prefix}:{digest}"

    def get(self, key: str) -> Any | None:
        with self._lock:
            item = self._data.get(key)
            if not item:
                return None
            expires, value = item
            if time.time() > expires:
                del self._data[key]
                return None
            return value

    def set(self, key: str, value: Any, ttl: float | None = None) -> None:
        with self._lock:
            if len(self._data) >= self.max_items:
                # drop oldest ~10%
                for k in list(self._data.keys())[: max(1, self.max_items // 10)]:
                    self._data.pop(k, None)
            self._data[key] = (time.time() + (ttl or self.default_ttl), value)


ai_cache = TTLCache()
