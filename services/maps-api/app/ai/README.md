# Phase 5 – AI Decision Engine

Provider-swappable intelligent transportation layer for CommuCircle maps-lab.

## Architecture

```
ai/
  providers/     # OpenAI | Ollama | Gemini | Claude | Heuristic
  decision_engine.py
  routing.py / multi_passenger.py / assignment.py
  demand.py / surge.py / eta.py
  fraud.py / safety.py / personalization.py
  queue.py / cache.py
  router.py
```

Business logic never imports a vendor SDK directly — only `AIProvider`.

## Configure

```env
AI_PROVIDER=heuristic   # openai | ollama | gemini | claude | local
OPENAI_API_KEY=
OLLAMA_URL=http://localhost:11434
GEMINI_API_KEY=
ANTHROPIC_API_KEY=
```

## Key APIs

| Path | Purpose |
|------|---------|
| `GET /v1/ai/insights` | Admin AI dashboard payload + heatmap |
| `POST /v1/ai/analyze` | Continuous ride analysis |
| `POST /v1/ai/recalculate` | Dynamic route/ETA refresh |
| `POST /v1/ai/assign` | Smart driver assignment |
| `POST /v1/ai/multi-passenger` | Pickup/dropoff order optimization |
| `POST /v1/ai/recommend` | Personalized suggestions |
| `POST /v1/ai/jobs` | Async non-blocking AI work |

Default provider is **heuristic** (deterministic, offline-safe). Swap providers without changing optimizers.
