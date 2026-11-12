from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any


class AIProvider(ABC):
    """
    Swap-friendly AI provider interface.
    Business logic must depend on this contract, never a concrete vendor.
    """

    name: str = "base"

    @abstractmethod
    async def complete(
        self,
        prompt: str,
        *,
        system: str | None = None,
        temperature: float = 0.2,
        max_tokens: int = 512,
    ) -> str:
        """Free-form text completion for insights / explanations."""

    @abstractmethod
    async def rank(
        self,
        candidates: list[dict[str, Any]],
        *,
        context: dict[str, Any],
    ) -> list[dict[str, Any]]:
        """
        Optionally re-rank scored candidates.
        Heuristic providers return candidates unchanged (already scored).
        LLM providers may adjust `aiBoost` fields.
        """

    async def health(self) -> dict[str, Any]:
        return {"provider": self.name, "ok": True}
