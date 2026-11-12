from __future__ import annotations

import os
from typing import Any

import httpx

from .base import AIProvider
from .heuristic import HeuristicProvider


class GeminiProvider(AIProvider):
    name = "gemini"

    def __init__(self) -> None:
        self.api_key = os.getenv("GEMINI_API_KEY", "")
        self.model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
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
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.model}:generateContent?key={self.api_key}"
        )
        body = {
            "contents": [
                {
                    "parts": [
                        {
                            "text": f"{system or 'CommuCircle AI'}\n\n{prompt}",
                        }
                    ]
                }
            ],
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": max_tokens,
            },
        }
        try:
            async with httpx.AsyncClient(timeout=20) as client:
                res = await client.post(url, json=body)
                res.raise_for_status()
                data = res.json()
                return data["candidates"][0]["content"]["parts"][0]["text"]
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
