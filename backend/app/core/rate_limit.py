from __future__ import annotations

import math
import threading
import time
from collections import OrderedDict, deque
from collections.abc import Callable

from fastapi import HTTPException, Request

from app.core.settings import get_settings


def _get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host
    return "unknown"


class SlidingWindowRateLimiter:
    """Thread-safe, bounded per-key sliding-window rate limiter."""

    def __init__(self, max_keys: int = 2000) -> None:
        self.max_keys = max_keys
        self._lock = threading.Lock()
        self._buckets: OrderedDict[str, deque[float]] = OrderedDict()

    def check(self, key: str, *, limit: int, window_seconds: int) -> tuple[bool, int]:
        if limit <= 0 or window_seconds <= 0:
            return True, 0

        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            timestamps = self._buckets.get(key)
            if timestamps is None:
                timestamps = deque()
                self._buckets[key] = timestamps
                while len(self._buckets) > self.max_keys:
                    self._buckets.popitem(last=False)
            else:
                self._buckets.move_to_end(key)

            while timestamps and timestamps[0] <= cutoff:
                timestamps.popleft()

            if len(timestamps) >= limit:
                retry_after = max(1, math.ceil(timestamps[0] + window_seconds - now))
                return False, retry_after

            timestamps.append(now)
            return True, 0

    def clear(self) -> None:
        with self._lock:
            self._buckets.clear()


RATE_LIMITER = SlidingWindowRateLimiter()


def rate_limit(scope: str, limit_attr: str) -> Callable[[Request], None]:
    """Build a FastAPI dependency that enforces per-IP limits for ``scope``."""

    def _dependency(request: Request) -> None:
        settings = get_settings()
        if not getattr(settings, "rate_limit_enabled", True):
            return

        limit = int(getattr(settings, limit_attr, 0))
        window_seconds = int(getattr(settings, "rate_limit_window_seconds", 60))
        client_ip = _get_client_ip(request)
        allowed, retry_after = RATE_LIMITER.check(
            f"{scope}:{client_ip}",
            limit=limit,
            window_seconds=window_seconds,
        )
        if not allowed:
            raise HTTPException(
                status_code=429,
                detail=f"Rate limit exceeded for {scope}. Please retry in {retry_after}s.",
                headers={"Retry-After": str(retry_after)},
            )

    return _dependency
