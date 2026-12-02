# Connect Performance Report

**Run:** 2026-11-27T17:16:37Z  
**Target:** localhost only  
**Artifact:** `Docs/communication-evidence/performance/connect-load-local.json`

## Measured (not invented)

| Scenario | N | OK | p50 | p95 | Notes |
|----------|---|----|-----|-----|-------|
| `GET /v1/health` | 200 | 200 | 547ms | 601ms | Local Nest |
| `GET /` web | 100 | 100 | 12.9s | 25.7s | **Next.js turbo DEV** — invalid as prod SLO |
| chat conversations | 150 | 150 | 2.3s | 2.6s | Auth burst |
| chat messages | 100 | 100 | 1.8s | 2.0s | After select optimization |

## Interpretation

- Zero failed requests under these bursts.
- p95 still above a strict 150–500ms messaging SLO on a single Windows dev box.
- **Not** a 1M-user proof. Next: Redis multi-node + PgBouncer + staging k6 with warm production builds.

## Mitigations applied this session

- `listMessages` lighter Prisma `select` + membership `findFirst`
- `/socket.io` edge proxy for realtime
- Optional Redis adapter when `REDIS_URL` set
