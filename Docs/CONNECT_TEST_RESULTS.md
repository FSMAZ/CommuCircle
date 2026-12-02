# Connect Test Results

**Updated:** 2026-11-27 22:15 PKT  
**Environment:** local API `127.0.0.1:3001`, web `127.0.0.1:3000`, Postgres `:5433`  
**Data:** dummy `@commucircle.test` accounts only (seed + `--cleanup`)

## Commands

```bash
node services/api/prisma/seed-connect-test-users.js
node scripts/connect-e2e-api.mjs
node scripts/connect-load-test.mjs
# screenshots via Cursor browser → Docs/communication-evidence/screenshots/
node services/api/prisma/seed-connect-test-users.js --cleanup   # when done
```

## API E2E matrix

Source: `Docs/communication-evidence/reports/connect-e2e-api.json`

| ID | Result |
|----|--------|
| AUTH_LOGIN | PASS |
| AUTHZ_UNAUTH | PASS |
| MSG_LIST / SEND / IDEMPOTENT / REPLY / EDIT / REACT | PASS |
| SCHED_CREATE / SHARE / CALENDAR | PASS |
| POLL_CREATE / VOTE | PASS |
| TASK_CREATE / COMPLETE | PASS |
| LOC_SHARE / UPDATE / STOP | PASS |
| CALL_START / HANGUP | PASS |
| CALL_MEDIA | **BLOCKED** (no LiveKit credentials) |
| CRYPTO_DEVICE | PASS |

**Summary:** 21 PASS · 0 FAIL · 1 BLOCKED

## Load probe (local only — not production, not 1M users)

Source: `Docs/communication-evidence/performance/connect-load-local.json`

| Scenario | Concurrency | OK | p95 |
|----------|-------------|-----|-----|
| health | 200 | 200/200 | ~307ms |
| web home (Next **dev**) | 100 | 100/100 | ~36s (**dev cold — not prod SLO**) |
| chat list | 150 | 150/150 | ~2.0s |
| chat messages | 100 | 100/100 | ~1.2s |

### Gaps found → actions

| Gap | Status |
|-----|--------|
| Web home p95 huge under burst | **Expected in `next dev`** — do not treat as production proof |
| Chat list/messages p95 > 500ms draft SLO under burst | **Mitigated:** lighter `listMessages` select + membership findFirst; still single-node Windows local |
| LiveKit media | **BLOCKED** until credentials |
| Seed users blocked by consents/schedule gates | **Fixed** in seed (consents + `weeklyScheduleCompletedAt`) |

**Honest capacity statement:** This proves API correctness under hundreds of concurrent local requests. It does **not** prove 1M concurrent users. Production scale needs Redis multi-node + measured k6 on staging.

## Screenshots

See `Docs/CONNECT_SCREENSHOT_INDEX.md`.

## Cleanup

```bash
node services/api/prisma/seed-connect-test-users.js --cleanup
```
