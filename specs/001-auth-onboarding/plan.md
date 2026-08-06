# Implementation Plan: Epic 01 — Authentication & Onboarding

**Branch**: `001-auth-onboarding` | **Date**: 2026-08-03 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/001-auth-onboarding/spec.md`  
**Research**: [research.md](./research.md) · **Data model**: [data-model.md](./data-model.md) · **Contracts**: [contracts/](./contracts/)

**Note**: Engineering plan only — no application source code is generated in this phase.

---

## Summary

Deliver CommuCircle’s identity foundation: email/password account creation, progressive email + phone verification, calm one-step onboarding, JWT access tokens with rotating opaque refresh tokens, Remember Me lifetimes, trusted devices, logout/reset session revocation, and Limited vs Completed gating — as a **modular monolith API + Expo mobile-first client**, with Design System tokens and Constitution-aligned security.

---

## Technical Context

**Language/Version**: TypeScript 5.x · Node.js 22 LTS  
**Primary Dependencies**: Expo (RN) · NestJS · PostgreSQL 16 · Redis 7 · Zod · Argon2id · jose/jsonwebtoken (RS256) · TanStack Query · pnpm workspaces  
**Storage**: PostgreSQL (system of record) · Redis (rate limits) · Secure device storage (refresh token)  
**Testing**: Vitest/Jest · Supertest · RN Testing Library · OpenAPI contract checks · security scenario suite  
**Target Platform**: iOS/Android primary; Expo Web desktop adaptation  
**Project Type**: Mobile + API monorepo (`apps/mobile`, `services/api`, `packages/*`)  
**Performance Goals**: Touch feedback ≤100ms; auth API p95 reads/writes per backend budgets; silent refresh without welcome flicker  
**Constraints**: Mobile-first; no social login; no routes/matching; privacy minimization; non-enumerating auth copy; WCAG 2.2 AA  
**Scale/Scope**: Design for millions of accounts; optimize first for habitual daily sign-in + morning OTP peaks  

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*  
*Source: `.specify/memory/constitution.md` + `sp/constitution/` (CommuCircle DNA v1.0.0)*

| Gate | Status | Notes |
|------|--------|-------|
| G1 Trust | **Pass** | Verification + session hygiene increase trust; no dark patterns (Trust device opt-in) |
| G2 Identity | **Pass** | Auth/onboarding only — no marketplace/gig/feed/dating |
| G3 Mobile-first | **Pass** | Expo phone-first steps; sticky CTAs; web is adaptation |
| G4 Design System | **Pass** | `packages/ui` primitives for all auth screens |
| G5 Visual | **Pass** | Brand tokens (teal/warm paper); no purple/neon |
| G6 Motion | **Pass** | Step transitions only; honor reduced motion |
| G7 Privacy | **Pass** | Email/phone/name/consent/device meta only; explain why |
| G8 Security | **Pass** | Server AuthZ; refresh rotation/replay revoke; fail closed |
| G9 Performance | **Pass** | Habitual sign-in path; silent refresh; Redis rate limits |
| G10 A11y | **Pass** | Labels, errors, AA, OTP paste in plan/tests |
| G11 Data | **Pass** | See `data-model.md` — relationships, indexes, migrations, backups, scale |
| G12 Never-become | **Pass** | Checked against `13-non-negotiable-rules.md` |

**Post-design re-check**: All gates remain **Pass**. No Complexity Tracking waivers required.

---

## Architecture

### Style

**Modular monolith** (`services/api`) exposing versioned REST `/v1`. Clients never hold authorization truth — server re-evaluates onboarding/verification gates.

```text
┌─────────────────────────────────────────────────────────┐
│  apps/mobile (Expo)  — auth & onboarding feature module │
│  packages/ui · packages/domain · packages/api-client    │
└──────────────────────────┬──────────────────────────────┘
                           │ HTTPS JSON /v1
┌──────────────────────────▼──────────────────────────────┐
│  services/api (NestJS modular monolith)                 │
│  Identity │ Verification │ Session │ Device │ Consent   │
│  Notification (transactional) │ Audit                   │
└───────┬──────────────────┬──────────────────┬───────────┘
        │                  │                  │
   PostgreSQL 16        Redis 7         Email/SMS ports
```

### Bounded Contexts (API modules)

| Module | Responsibility |
|--------|----------------|
| **Identity** | Signup, login credential check, password reset, profile display name, `/me` |
| **Verification** | Email/phone challenges, OTP issue/verify, channel uniqueness |
| **Session** | JWT access issue, refresh rotate/replay, logout, revoke-all |
| **Device** | Trusted device CRUD, device binding metadata on sessions |
| **Consent** | Terms/privacy acknowledgement versions |
| **Notification** | Security emails (password changed, new device, reset) |
| **Audit** | Security event records (no secrets) |

### Trust Gating

| Gate | Rule |
|------|------|
| Authenticated | Valid access JWT |
| Email verified | `email_verified_at IS NOT NULL` |
| Phone verified | `phone_verified_at IS NOT NULL` |
| Onboarding completed | State machine `Completed` + consents |
| Community-ready (future epics) | Must require Completed — enforced later |

### Session Architecture

1. Login/signup → create `sessions` row + `refresh_token_families`  
2. Issue JWT access (`sub`, `sid`, `exp=15m`) + opaque refresh  
3. Refresh → rotate refresh (hash new, invalidate old), detect reuse → revoke family  
4. Logout / password reset / device revoke → revoke affected sessions/families  

### Delivery Ports

- `EmailSender.sendOtp` / `sendSecurityNotice`  
- `SmsSender.sendOtp`  
Adapters selected per environment; domain never imports vendor SDKs directly.

---

## Frontend Modules

| Module | Screens / responsibilities |
|--------|----------------------------|
| `features/auth/welcome` | Calm entry: Create account / Sign in |
| `features/auth/sign-up` | Stepped: email → password → display name |
| `features/auth/sign-in` | Email, password, Remember Me |
| `features/auth/forgot-password` | Request + confirm reset + new password |
| `features/auth/verify-email` | OTP entry, resend, change email (limited) |
| `features/auth/verify-phone` | Phone + country code, OTP, why-copy |
| `features/auth/consent` | Terms/privacy accept |
| `features/auth/ready` | Onboarding-complete empty/ready handoff |
| `features/auth/devices` | Trusted devices list + revoke + trust CTA |
| `features/auth/session` | Secure store, refresh interceptor, sign-out |
| `features/auth/routing` | State-based navigator (Limited vs Completed) |

### Navigation Rules

- Auth stack separate from app shell.  
- Cold start: bootstrap `/v1/me` → route to next incomplete step or ready.  
- One primary CTA per screen; back never destroys completed verifications.

---

## Backend Modules

| Nest module | Key application services |
|-------------|--------------------------|
| `IdentityModule` | `RegisterAccount`, `AuthenticatePassword`, `ChangePassword`, `GetMe`, `UpdateDisplayName`, `CorrectUnverifiedEmail` |
| `VerificationModule` | `IssueEmailOtp`, `VerifyEmailOtp`, `IssuePhoneOtp`, `VerifyPhoneOtp` |
| `SessionModule` | `IssueSession`, `RefreshSession`, `RevokeSession`, `RevokeAllSessions` |
| `DeviceModule` | `TrustDevice`, `ListDevices`, `RevokeDevice` |
| `ConsentModule` | `AcceptConsents`, `GetRequiredConsents` |
| `NotificationModule` | Templates + dispatch via ports |
| `AuditModule` | Append security events |
| `RateLimitModule` | Redis-backed guards |

Cross-cutting: `AuthGuard` (JWT), `RequestIdMiddleware`, normalized exception filter matching contract error shape.

---

## Database Impact

Greenfield schema for identity (see [data-model.md](./data-model.md)):

**Tables**: `accounts`, `profiles`, `consent_acknowledgements`, `verification_challenges`, `sessions`, `refresh_tokens`, `trusted_devices`, `security_events`, `outbox_messages` (optional reliable delivery).

**Critical constraints**:
- Unique email (ci) and unique phone when present  
- Enum/check for onboarding_state and challenge purpose  
- Refresh token hashes unique; family_id for rotation  

**Indexes**: email, phone, session account_id, refresh lookup by hash, challenges by account+purpose+active, devices by account.

**Migrations**: Expand-only for v1; numbered SQL/ORM migrations immutable after merge.

**Backups**: Managed Postgres PITR; RPO ≤ 5 min target once production; auth DB is tier-0.

**Scale notes**: Accounts grow large; sessions/challenges partitioned/archived by time later; hot path is login + refresh by token hash (indexed).

---

## API Design

Source of truth: [contracts/openapi.yaml](./contracts/openapi.yaml)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/v1/auth/register` | Public | Create account + session |
| POST | `/v1/auth/login` | Public | Password login + session |
| POST | `/v1/auth/logout` | Access | Revoke current session |
| POST | `/v1/auth/refresh` | Refresh | Rotate refresh, new access |
| POST | `/v1/auth/password/forgot` | Public | Request reset (non-enumerating) |
| POST | `/v1/auth/password/reset` | Public | Complete reset + revoke sessions |
| GET | `/v1/me` | Access | Account + onboarding state |
| PATCH | `/v1/me` | Access | Display name (rules) |
| PATCH | `/v1/me/email` | Access | Correct unverified email |
| POST | `/v1/me/email/verification` | Access | Issue email OTP |
| POST | `/v1/me/email/verification/confirm` | Access | Confirm email OTP |
| POST | `/v1/me/phone/verification` | Access | Start phone OTP (set pending phone) |
| POST | `/v1/me/phone/verification/confirm` | Access | Confirm phone OTP |
| POST | `/v1/me/consents` | Access | Accept required consents |
| GET | `/v1/me/devices` | Access | List trusted devices |
| POST | `/v1/me/devices` | Access | Trust current device |
| DELETE | `/v1/me/devices/{deviceId}` | Access | Revoke device |
| POST | `/v1/me/sessions/revoke-all` | Access | End all sessions |

**Standards**: ISO timestamps UTC; opaque ULID/UUID ids; `Idempotency-Key` on register + verify confirms; rate-limit headers/`Retry-After` on 429; error envelope per Constitution.

---

## Folder Structure

```text
apps/
  mobile/                          # Expo app (iOS/Android/Web)
    src/
      app/                         # navigation roots
      features/auth/               # epic feature module
      lib/session/                 # secure token handling
packages/
  ui/                              # Design System primitives + tokens
  domain/                          # Zod schemas, onboarding state machine, error codes
  api-client/                      # Typed client from OpenAPI
  config/                          # eslint/tsconfig shared
services/
  api/                             # NestJS modular monolith
    src/
      modules/identity/
      modules/verification/
      modules/session/
      modules/device/
      modules/consent/
      modules/notification/
      modules/audit/
      modules/rate-limit/
      common/                      # guards, filters, ports
    test/
infra/                             # IaC, env templates (no secrets)
specs/001-auth-onboarding/         # this plan + contracts
sp/constitution/                   # binding DNA
```

**Structure Decision**: Mobile + API monorepo per Constitution (`apps/mobile`, `services/api`, shared packages). No separate native repos for Epic 01.

---

## Reusable Components (`packages/ui`)

| Component | Use in Epic 01 |
|-----------|----------------|
| `Screen` | Safe-area, padding tokens |
| `BrandHeader` / wordmark slot | Welcome |
| `TextField` | Email, name, phone (labeled) |
| `PasswordField` | Show/hide, rules hint |
| `OtpField` | 6-digit, paste |
| `Button` | primary/secondary/danger |
| `IconButton` | back, show password |
| `FormHelperText` / `FieldError` | Validation |
| `StickyFooter` | Thumb-zone CTA |
| `InlineSpinner` | Button loading |
| `ListRow` / `SkeletonList` | Trusted devices |
| `EmptyState` | Ready / devices empty |
| `Banner` | Calm session expired |
| `CountryCodePicker` | Phone step |
| `Checkbox` / `ConsentRow` | Terms accept |
| Tokens | color/space/type/radius from Constitution |

**Rule**: Feature screens compose these only — no one-off buttons/inputs.

---

## State Management

| Concern | Approach |
|---------|----------|
| Access token | Memory only |
| Refresh token | Platform secure storage |
| Remember Me | Flag stored with refresh session metadata from login response |
| `/v1/me` | TanStack Query; source of onboarding routing |
| Form drafts | Local component state; survive soft errors |
| Trusted devices | Query + mutation invalidation |
| Global bus | Not used |

**Refresh interceptor**: On 401 from API, single-flight refresh; queue parallel requests; on failure clear session → Welcome with “Session expired”.

---

## Security Strategy

1. TLS everywhere; HSTS on web.  
2. Argon2id password hashes; constant-time compare wrappers where applicable.  
3. JWT access RS256; short TTL; validate `exp`/`iss`/`aud`/`sid`.  
4. Refresh: opaque, hashed at rest, rotated, family revoke on reuse.  
5. Logout / password reset / device revoke terminate credentials.  
6. Rate limits (Redis): login, register, OTP issue/verify, forgot password.  
7. Non-enumerating copy on login failure & forgot-password request.  
8. OTP never logged in full; not in analytics.  
9. Secure client storage; no tokens in deep link query logs.  
10. CSRF: N/A for bearer-native; if web cookie mode later, add CSRF — default plan uses Authorization bearer + secure refresh store.  
11. Fail closed on authz uncertainty.  
12. Security emails on password change/reset and new trusted device.  
13. Dependency scanning in CI.  
14. Secrets only in env/secret manager.

---

## Validation Strategy

| Layer | Mechanism |
|-------|-----------|
| Contract | `contracts/openapi.yaml` |
| Shared rules | `packages/domain` Zod (password, OTP, email, phone, display name) |
| API | Validate body/query against schemas before services |
| Client | Same Zod schemas for inline errors |
| Domain invariants | Unique email/phone; state machine transitions in services |
| OTP/password | Spec PR-* and OTP-* encoded as shared constants |

**Onboarding state machine** (server-authoritative):

`Started` → `EmailVerified` → `PhoneVerified` → `Completed`  
Illegal skips rejected with `ONBOARDING_STEP_REQUIRED`.

---

## Testing Strategy

| Layer | What |
|-------|------|
| Unit | Password rules, OTP attempt logic, state transitions, refresh reuse detection |
| Integration | Register→verify email→phone→consents; login refresh logout; reset revokes sessions |
| Contract | OpenAPI response/request conformance |
| Security | Enumeration wording, rate limit 429, replay revoke, expired OTP, phone uniqueness |
| Client | Screen validation, routing by `/me` state, OTP paste, a11y roles |
| E2E smoke | Happy path signup+verify (dev OTP) + login Remember Me |

**Definition of done for plan→tasks**: Map each P1 acceptance scenario to at least one automated test id.

---

## Performance Strategy

- Index hot lookups (email, refresh hash, session id).  
- Avoid N+1 on `/me` (single query/join).  
- Redis for rate limits — not Postgres counters.  
- Silent refresh; prefetch `/me` on app foreground if access near expiry.  
- OTP providers async via outbox if latency spikes (issue response after durable challenge write).  
- Measure p95 on login/register/refresh/verify in staging load smoke.  
- Client: minimal auth bundle; no heavy illustration on critical path.

---

## Deployment Considerations

- Environments: `dev` / `staging` / `prod`  
- Containers for API; managed Postgres + Redis  
- Migrations in CI before traffic switch; expand/contract discipline  
- Feature flag optional: `phone_verification_required` (default on) for emergency only  
- Email/SMS credentials per env; prod sends real OTP only  
- Rollback: previous API image + forward-compatible schema  
- Avoid auth deploys at local commute peaks once live  
- Smoke: register (staging), login, refresh, logout after deploy  

---

## Potential Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| SMS cost/abuse | Budget + spam | Strict rate limits, captcha later if needed, monitor |
| SMS deliverability | Onboarding drop-off | Clear resend UX; consider WhatsApp adapter later via port |
| Refresh token theft | Account takeover | Rotation + reuse revoke; secure storage; device revoke |
| Account enumeration bugs | Privacy/security | Centralize response copy; tests |
| Email typos | Stuck users | Limited unverified email change |
| Expo secure store quirks | Session loss | Integration tests per platform; clear UX on re-login |
| Clock skew OTP | False expiry | Server time authoritative; skew tolerance small |
| Over-fetch JWT claims for gates | Stale verification | Prefer `/me` + server checks over trusting JWT flags alone |

---

## Technical Decisions

See [research.md](./research.md) for full ADR-style records. Headline locks:

1. Expo mobile-first + web adaptation  
2. NestJS modular monolith  
3. PostgreSQL + Redis  
4. JWT access (15m, RS256) + opaque rotating refresh  
5. Argon2id  
6. Zod shared validation  
7. Provider ports for email/SMS  
8. TanStack Query + secure session module (no Redux)  

📋 Architectural decision detected: stack + token model above are cross-cutting — Document as ADRs? Run `/sp.adr` for “Auth session token model” and “Monorepo client/API stack” if you want formal records.

---

## Dependencies

| Dependency | Type | Notes |
|------------|------|-------|
| Constitution v1.0.0 | Binding | UX/security gates |
| Spec Epic 01 | Binding | Behaviour |
| PostgreSQL / Redis | Infra | Required for deploy |
| Email provider | External | OTP + security notices |
| SMS provider | External | Phone OTP |
| Expo / NestJS / pnpm | Toolchain | Per research |
| Future epics | Downstream | Must respect Completed gate |

**Non-dependencies (explicit)**: Social IdPs, KYC vendors, maps, matching services.

---

## Migration Strategy

**Greenfield** — no legacy user store.

1. **Schema v1**: Apply full Epic 01 migrations to empty database.  
2. **Seed**: Required consent document versions (`terms_v1`, `privacy_v1`).  
3. **Key management**: Generate RS256 keypair; store private key in secrets; publish `kid`.  
4. **Expand later**: Additive columns only for profile growth; never break token `sid` meaning.  
5. **Token migration**: If signing keys rotate, support dual `kid` verify window.  
6. **Challenge cleanup**: Scheduled job deletes expired challenges > retention (e.g. 7 days).  
7. **Session cleanup**: Purge revoked/expired refresh rows in batches.  
8. **No dual-write**: N/A (no prior system).  

If a future import of users appears, require a dedicated migration epic — out of scope now.

---

## Project Structure (Docs)

```text
specs/001-auth-onboarding/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/           # Phase 1 OpenAPI
├── spec.md
├── checklists/
└── tasks.md             # Phase 2 via /sp.tasks — NOT created here
```

---

## Complexity Tracking

> No Constitution violations requiring waiver.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

---

## Implementation Sequence (for `/sp.tasks`)

1. Monorepo scaffold + UI tokens  
2. Data migrations + Identity/Session core  
3. Register/Login/Logout/Refresh  
4. Email verification  
5. Phone verification  
6. Password forgot/reset  
7. Consents + onboarding completion  
8. Trusted devices  
9. Client auth feature module + routing  
10. Security/contract/a11y test hardening  
11. Staging deploy smoke  

---

## Plan Exit Criteria

- [x] research.md resolves stack unknowns  
- [x] data-model.md documents schema impact  
- [x] contracts/ define API  
- [x] quickstart.md explains local run path  
- [x] Constitution gates pass  
- [x] tasks.md via `/sp.tasks`  
