from __future__ import annotations

import os
from typing import Any

import httpx

from .base import AIProvider
from .heuristic import HeuristicProvider


class OpenAIProvider(AIProvider):
    name = "openai"

    def __init__(self) -> None:
        self.api_key = os.getenv("OPENAI_API_KEY", "")
        self.model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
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
            return await self._fallback.complete(
                prompt, system=system, temperature=temperature, max_tokens=max_tokens
            )
        headers = {"Authorization": f"Bearer {self.api_key}"}
        body = {
            "model": self.model,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "messages": [
                {
                    "role": "system",
                    "content": system
                    or "You are CommuCircle AI, optimizing community ride-sharing in Pakistan.",
                },
                {"role": "user", "content": prompt},
            ],
        }
        try:
            async with httpx.AsyncClient(timeout=20) as client:
                res = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers=headers,
                    json=body,
                )
                res.raise_for_status()
                data = res.json()
                return data["choices"][0]["message"]["content"]
        except Exception:
            return await self._fallback.complete(prompt, system=system)

    async def rank(
        self,
        candidates: list[dict[str, Any]],
        *,
        context: dict[str, Any],
    ) -> list[dict[str, Any]]:
        # Keep deterministic scores; LLM can narrate separately
        return await self._fallback.rank(candidates, context=context)

    async def health(self) -> dict[str, Any]:
        return {
            "provider": self.name,
            "ok": True,
            "configured": bool(self.api_key),
            "model": self.model,
        }
