# Phase 4 – Real-time ride engine (maps-lab)

In-memory, production-shaped engine for live tracking and corridor matching.

## Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/v1/engine/health` | Engine + WS client count |
| POST | `/v1/engine/rides` | Register published ride (polyline, seats, details) |
| GET | `/v1/engine/rides` | List rides |
| POST | `/v1/engine/rides/{id}/action` | Lifecycle transitions |
| GET | `/v1/engine/rides/{id}/eta` | Live ETA / progress |
| POST | `/v1/engine/tracking` | GPS upsert (validated, rate-limited) |
| POST | `/v1/engine/match` | Corridor match + compatibility score |
| POST | `/v1/engine/smart-stops` | Smart pickup / drop-off suggestions |
| POST | `/v1/engine/requests` | Passenger seat request |
| POST | `/v1/engine/requests/{id}/respond` | Driver accept / reject |
| WS | `/v1/ws/tracking` | Live location, requests, status |

## Matching

Passengers are scored against the **route polyline corridor** (default 500m; presets 250/500/750/1000). Crow-flies alone is never used for eligibility.

## Scaling notes

Swap `EngineStore` for Redis + PostGIS later without changing client contracts. WebSocket hub can move to Redis pub/sub.
