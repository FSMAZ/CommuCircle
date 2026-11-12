from __future__ import annotations

import os
from typing import Any

import httpx

from .base import AIProvider
from .heuristic import HeuristicProvider


class ClaudeProvider(AIProvider):
    name = "claude"

    def __init__(self) -> None:
        self.api_key = os.getenv("ANTHROPIC_API_KEY", "")
        self.model = os.getenv("CLAUDE_MODEL", "claude-3-5-haiku-latest")
        self._fallback = HeuristicProvider()

    async def complete(
        self,
        prompt: str,
        *,
        system: str | None = None,
        temperature: float = 0.2,
        max_tokens: int = 512,
    ) -> str:
        if not self.api_key:
            return await self._fallback.complete(prompt, system=system)
        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        }
        body = {
            "model": self.model,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "system": system
            or "You are CommuCircle AI for community ride optimization in Pakistan.",
            "messages": [{"role": "user", "content": prompt}],
        }
        try:
            async with httpx.AsyncClient(timeout=20) as client:
                res = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers=headers,
                    json=body,
                )
                res.raise_for_status()
                data = res.json()
                parts = data.get("content") or []
                return "".join(p.get("text", "") for p in parts if p.get("type") == "text")
        except Exception:
            return await self._fallback.complete(prompt, system=system)

    async def rank(
        self,
        candidates: list[dict[str, Any]],
        *,
        context: dict[str, Any],
    ) -> list[dict[str, Any]]:
        return await self._fallback.rank(candidates, context=context)

    async def health(self) -> dict[str, Any]:
        return {
            "provider": self.name,
            "ok": True,
            "configured": bool(self.api_key),
            "model": self.model,
        }
