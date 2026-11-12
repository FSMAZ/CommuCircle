from __future__ import annotations

import os
from typing import Any

import httpx

from .base import AIProvider
from .heuristic import HeuristicProvider


class OllamaProvider(AIProvider):
    name = "ollama"

    def __init__(self) -> None:
        self.base = os.getenv("OLLAMA_URL", "http://localhost:11434").rstrip("/")
        self.model = os.getenv("OLLAMA_MODEL", "llama3.2")
        self._fallback = HeuristicProvider()

    async def complete(
        self,
        prompt: str,
        *,
        system: str | None = None,
        temperature: float = 0.2,
        max_tokens: int = 512,
    ) -> str:
        try:
            async with httpx.AsyncClient(timeout=25) as client:
                res = await client.post(
                    f"{self.base}/api/generate",
                    json={
                        "model": self.model,
                        "prompt": f"{system or ''}\n\n{prompt}".strip(),
                        "stream": False,
                        "options": {"temperature": temperature, "num_predict": max_tokens},
                    },
                )
                res.raise_for_status()
                return str(res.json().get("response") or "")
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
        ok = False
        try:
            async with httpx.AsyncClient(timeout=3) as client:
                r = await client.get(f"{self.base}/api/tags")
                ok = r.status_code == 200
        except Exception:
            ok = False
        return {"provider": self.name, "ok": ok, "model": self.model, "base": self.base}
