from __future__ import annotations

import os

from .base import AIProvider
from .claude_provider import ClaudeProvider
from .gemini_provider import GeminiProvider
from .heuristic import HeuristicProvider
from .ollama_provider import OllamaProvider
from .openai_provider import OpenAIProvider

_PROVIDERS = {
    "heuristic": HeuristicProvider,
    "local": HeuristicProvider,
    "openai": OpenAIProvider,
    "ollama": OllamaProvider,
    "gemini": GeminiProvider,
    "claude": ClaudeProvider,
}

_singleton: AIProvider | None = None


def get_provider(name: str | None = None) -> AIProvider:
    global _singleton
    key = (name or os.getenv("AI_PROVIDER", "heuristic")).lower().strip()
    if _singleton is not None and _singleton.name == key:
        return _singleton
    cls = _PROVIDERS.get(key, HeuristicProvider)
    _singleton = cls()
    return _singleton


def reset_provider() -> None:
    global _singleton
    _singleton = None


def list_providers() -> list[str]:
    return sorted(_PROVIDERS.keys())
