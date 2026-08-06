# Research: Epic 01 — Authentication & Onboarding

**Branch**: `001-auth-onboarding`  
**Date**: 2026-08-03  
**Purpose**: Resolve technical unknowns and lock architectural decisions before design contracts.

---

## Decision 1 — Client Platform

**Decision**: Expo (React Native) as the primary mobile-first client, with Expo Web as the desktop adaptation of the same flows.

**Rationale**:
- Constitution mandates mobile-first; desktop is adaptation only.
- One TypeScript codebase for iOS/Android/Web reduces duplicated auth UX.
- Aligns with shared `packages/domain` and `packages/ui` tokens.

**Alternatives considered**:
| Option | Why rejected |
|--------|----------------|
| Flutter + separate web | Strong mobile, weaker shared TS domain with API types |
| Next.js PWA only | Web-first risk; thumb UX often compromised |
| Native Swift/Kotlin dual | Highest craft, too slow for Epic 01 foundation |

---

## Decision 2 — API Runtime

**Decision**: Modular monolith API in **Node.js 22 + NestJS (TypeScript)** under `services/api`.

**Rationale**:
- Domain modules map cleanly (Identity, Verification, Session, Device, Consent).
- Shared types with clients via `packages/domain`.
- Constitution prefers modular monolith until boundaries prove otherwise.

**Alternatives considered**:
| Option | Why rejected |
|--------|----------------|
| Fastify bare | Less structure for auth domain boundaries at team scale |
| FastAPI (Python) | Excellent, but splits language from TS client packages |
| Separate auth microservice day 1 | Over-engineering for Epic 01 |

---

## Decision 3 — Primary Database

**Decision**: **PostgreSQL 16** as system of record for accounts, sessions, devices, challenges, consents.

**Rationale**: Relational integrity for uniqueness (email/phone), FK constraints, and auditability. Constitution: relational first for trust entities.

**Alternatives considered**: MongoDB (weaker relational constraints for uniqueness/state); DynamoDB (premature for this access pattern).

---

## Decision 4 — Session Token Strategy

**Decision**:
- **Access token**: JWT (signed), **15 minutes**, carries `sub` (account id), `sid` (session id), `ver` flags snapshot optional / prefer server re-check for gates.
- **Refresh token**: **Opaque** random credential, stored **hashed** in DB, **rotated** on every refresh, bound to `session_family_id`.
- **Replay**: reuse of an already-rotated refresh token **revokes the entire family**.

**Rationale**: Spec requires JWT strategy for access + refresh behaviour with rotation/replay. Opaque refresh tokens enable reliable server-side revoke (logout, password reset, device revoke) without JWT blocklists for every refresh.

**Alternatives considered**:
| Option | Why rejected |
|--------|----------------|
| JWT refresh tokens | Harder revoke/rotation hygiene |
| Server-only opaque sessions (no JWT access) | Spec explicitly asks for JWT access strategy |
| Stateful session cookies only | Less natural for native mobile API clients |

**Signing**: Start with **RS256** (asymmetric) so future workers/services can verify access tokens without sharing a symmetric secret. Keys in secret manager; `kid` in JWT header.

---

## Decision 5 — Password Hashing

**Decision**: **Argon2id** with modern parameters (memory/time/parallelism tuned for server class; documented in ops runbook).

**Rationale**: Constitution/security best practice; memory-hard vs brute force.

**Alternatives**: bcrypt (acceptable fallback), scrypt — Argon2id preferred.

---

## Decision 6 — OTP Delivery

**Decision**: Provider-agnostic ports:
- `EmailSender` → transactional email (default adapter: **Resend** or **AWS SES**; pick one in deploy env).
- `SmsSender` → SMS OTP (default adapter: **Twilio**).

Email verification: **6-digit OTP primary UX** (paste-friendly); optional single-use link that hits the same verify endpoint semantics.

**Rationale**: Spec requires deliverable OTP; channel vendors are swappable without domain changes.

**Dev/Test**: Outbox table + console/Mailhog capture; fixed OTP only in non-prod when `OTP_DEV_MODE=1`.

---

## Decision 7 — Rate Limiting & Ephemeral State

**Decision**: **Redis 7** for:
- Rate limit counters (login, signup, OTP, reset)
- Optional short-lived OTP issue locks

Authoritative OTP records and refresh tokens remain in **PostgreSQL** (durability + audit).

**Rationale**: Fast counters for commute-hour abuse without overloading Postgres; durable security objects stay relational.

---

## Decision 8 — State Management (Client)

**Decision**:
- **Server state**: TanStack Query (auth bootstrap, trusted devices, me/profile).
- **Auth session**: small dedicated secure-store module (access in memory; refresh in secure storage).
- **Onboarding UI state**: local screen state + persisted `onboarding_state` from `/v1/me`.
- **No global Redux** unless a later epic proves need.

**Rationale**: Constitution — avoid global state for local UI; cache server data explicitly.

---

## Decision 9 — Validation Strategy

**Decision**: Shared schemas in `packages/domain` using **Zod**; NestJS DTOs mirror via zod → OpenAPI generation or explicit contract sync from `contracts/openapi.yaml` as source of truth.

**Flow**: Contract (OpenAPI) → domain schemas → API validation pipe → client forms.

**Rationale**: One rule surface for password/OTP/email/phone; prevents FE/BE drift.

---

## Decision 10 — API Style

**Decision**: Versioned REST `/v1/...`, JSON, cursor where lists grow (trusted devices can be offset/limit initially; prefer cursor for consistency).

Error shape per Constitution (`code`, `message`, `details`, `request_id`).

**Idempotency**: `Idempotency-Key` on signup and OTP verify mutations.

---

## Decision 11 — Monorepo Tooling

**Decision**: **pnpm workspaces + Turborepo** (or pnpm only if Turbo deferred).

**Rationale**: Matches constitution package layout; shared lint/tsconfig.

---

## Decision 12 — Testing Stack

**Decision**:
- API: Jest/Vitest + Supertest (integration), contract tests against OpenAPI
- Domain: pure unit tests for password/OTP/onboarding state machine
- Client: Jest + React Native Testing Library; Detox/Maestro smoke later
- Security: dedicated tests for refresh replay, rate limit, enumeration copy

---

## Decision 13 — Deployment Shape

**Decision**:
- `services/api` container on managed compute (Fly.io / Render / AWS ECS — env-specific)
- Managed Postgres + Managed Redis
- CI: lint, typecheck, unit, integration, OpenAPI diff
- Secrets via platform secret store
- Staging mirrors prod shape

Avoid risky deploys in local morning/evening commute peaks once live.

---

## Resolved Clarifications

| Topic | Resolution |
|-------|------------|
| Native vs web-first | Expo mobile-first + web adaptation |
| JWT vs opaque sessions | JWT access + opaque rotating refresh |
| Phone OTP channel | SMS via provider port (Twilio default) |
| Email OTP vs link | OTP primary; link optional equivalent |
| Microservices | No — modular monolith |
| Social login | Out of scope (spec) |

No remaining NEEDS CLARIFICATION for Epic 01 planning.
