# Quickstart: Epic 01 — Authentication & Onboarding

**Audience**: Engineers implementing or reviewing this epic  
**Branch**: `001-auth-onboarding`  
**Date**: 2026-08-03

This document describes how to run the system **once scaffolded**. It does not contain application source — follow `/sp.tasks` then implement.

---

## Prerequisites

- Node.js 22+
- pnpm 9+
- Docker (PostgreSQL 16 + Redis 7)
- Expo CLI / EAS tooling for mobile
- Access to email/SMS provider credentials (or local catcher)

---

## Repository Layout (target)

```text
apps/mobile          # Expo client
services/api         # NestJS API
packages/ui          # Design system
packages/domain      # Shared Zod + state machine
packages/api-client  # Typed OpenAPI client
```

---

## 1. Infrastructure (local)

```bash
# From repo root — compose file to be added during implementation
docker compose up -d postgres redis
```

Expected services:

| Service | Port (local) |
|---------|----------------|
| Postgres | 5432 |
| Redis | 6379 |
| Mail catcher (optional) | 8025 UI |

---

## 2. API

```bash
cd services/api
pnpm install
cp .env.example .env   # fill DATABASE_URL, REDIS_URL, JWT keys, OTP_DEV_MODE
pnpm migration:run
pnpm dev
```

Health: `GET /health` (to be implemented)  
OpenAPI: import `specs/001-auth-onboarding/contracts/openapi.yaml`

### Dev OTP mode

Set `OTP_DEV_MODE=1` in non-prod so OTPs are retrievable from logs/outbox UI — **never in production**.

---

## 3. Mobile client

```bash
cd apps/mobile
pnpm install
pnpm start
```

Configure API base URL to local machine (Android emulator `10.0.2.2`, iOS simulator localhost, device LAN IP).

---

## 4. Happy-path manual smoke

1. Welcome → Create account  
2. Register email/password/display name  
3. Verify email with OTP  
4. Verify phone with OTP  
5. Accept consents → Ready state  
6. Sign out → Sign in with Remember Me  
7. Kill app, relaunch — still signed in  
8. Trust device → revoke device → confirm re-auth as designed  
9. Forgot password → reset → old sessions dead  

---

## 5. Automated checks (once implemented)

```bash
pnpm turbo test
pnpm --filter api test:integration
pnpm --filter api test:contract
```

Critical security cases: refresh replay, rate limit, non-enumeration, phone uniqueness.

---

## 6. Constitution reminders

- Mobile-first screens only; use `packages/ui` tokens  
- No marketplace/social-feed features in this epic  
- Explain why for email/phone  
- Fail closed on auth uncertainty  

---

## 7. Next command

Break this plan into executable work:

```text
/sp.tasks
```
