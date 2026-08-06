# Data Model: Epic 00 — Project Foundation

**Branch**: `002-project-foundation`  
**Date**: 2026-08-03  

## Scope

Epic 00 does **not** introduce product domain tables (accounts, routes, circles, etc.).  
Those belong to later epics (e.g. Authentication).

This document records **platform-level data/config concepts** and infra readiness only.

---

## Persistent Store

| Store | Epic 00 usage |
|-------|----------------|
| PostgreSQL 16 | Provisioned via Docker Compose; **no migrations required** for foundation runtime |
| Redis 7 | Provisioned via Docker Compose; unused by health-only API unless rate-limit stub added |

**Decision**: API `/v1/health` and `/v1/ready` MUST work without a successful DB connection in Epic 00. Readiness MAY report `postgres: skipped` / `redis: skipped` until dependents exist.

---

## Logical Entities (Non-DB)

### EnvironmentConfig

| Field | Notes |
|-------|-------|
| appEnv | `local` \| `staging` \| `production` |
| apiBaseUrl | Public client config |
| logLevel | Server |
| corsOrigins | Server allowlist |

### HealthStatus

| Field | Notes |
|-------|-------|
| status | `ok` |
| service | `api` |
| timestamp | ISO-8601 UTC |
| requestId | Echo/correlation |

### ReadyStatus

| Field | Notes |
|-------|-------|
| status | `ready` \| `degraded` \| `not_ready` |
| checks | map of dependency → `up` \| `down` \| `skipped` |

### ApiErrorEnvelope

| Field | Notes |
|-------|-------|
| code | Stable machine code |
| message | User-safe |
| details | Optional object |
| request_id | Correlation |

### DesignToken

Not stored in DB — versioned in `packages/ui` source. Semantic names are the contract.

---

## Relationships

```text
EnvironmentConfig → configures → WebApp + ApiService
ApiService → emits → HealthStatus / ReadyStatus / ApiErrorEnvelope
WebApp → consumes → ApiErrorEnvelope via api-client
```

---

## Migrations

**None** in Epic 00.

When Epic 01 arrives: follow Constitution expand/contract and document relationships/indexes per `sp/constitution/08-database.md`.

---

## Backups & Scale

- Backups: N/A for empty schema; enable when first product migration merges.  
- Scale: vertical API + edge web; no sharding concerns in Epic 00.
