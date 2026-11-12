from __future__ import annotations

from typing import Any

from .base import AIProvider


class HeuristicProvider(AIProvider):
    """
    Local deterministic 'AI' — production-safe default.
    Uses rule/optimization outputs; no external network.
    """

    name = "heuristic"

    async def complete(
        self,
        prompt: str,
        *,
        system: str | None = None,
        temperature: float = 0.2,
        max_tokens: int = 512,
    ) -> str:
        # Compact structured summary from prompt keywords
        lower = prompt.lower()
        bits: list[str] = []
        if "surge" in lower:
            bits.append("Balance demand with driver incentives before raising fares.")
        if "eta" in lower:
            bits.append("ETA confidence improves with corridor adherence and historical speeds.")
        if "route" in lower:
            bits.append("Prefer direction-aligned routes with minimal multi-stop detour.")
        if "fraud" in lower:
            bits.append("Flag impossible GPS jumps and repeated cancel patterns.")
        if not bits:
            bits.append(
                "CommuCircle heuristic engine recommends corridor-efficient community rides."
            )
        return " ".join(bits)[:max_tokens]

    async def rank(
        self,
        candidates: list[dict[str, Any]],
        *,
        context: dict[str, Any],
    ) -> list[dict[str, Any]]:
        return sorted(
            candidates,
            key=lambda c: float(c.get("score") or c.get("aiScore") or 0),
            reverse=True,
        )
