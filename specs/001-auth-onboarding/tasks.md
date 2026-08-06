# Tasks: Epic 01 — Authentication & Onboarding

**Input**: Design documents from `/specs/001-auth-onboarding/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/  
**Tests**: Required per task (Engineering Manager mandate for this epic)  
**Branch**: `001-auth-onboarding`

## Complexity Scale

| Size | Meaning |
|------|---------|
| XS | ≤ 1 hour |
| S | ≤ half day |
| M | ≤ 1 day (split further if growing) |

## Priority Scale

| Priority | Meaning |
|----------|---------|
| P0 | Blocking foundation |
| P1 | MVP / critical path (spec P1 stories) |
| P2 | Important after MVP |
| P3 | Nice-to-have within epic |

## Format

- Checklist line: `- [ ] [ID] [P?] [USn?] Title — path hint` (`[P]` = parallelizable)
- Each task card includes: Description, Priority, Dependencies, Complexity, Acceptance Criteria, Definition of Done, Testing Requirements

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Empty monorepo runnable shells — no business logic yet.

### T001 — Create pnpm workspace root
- [x] T001 Create pnpm workspace root in `pnpm-workspace.yaml` and root `package.json`
- **Priority**: P0
- **Dependencies**: None
- **Complexity**: XS
- **Description**: Define workspaces for `apps/*`, `packages/*`, `services/*`. Add private root scripts placeholders.
- **Acceptance Criteria**:
  - Workspace globs include mobile, api, ui, domain, api-client, config
  - `pnpm -r list` works from root (even with empty packages)
- **Definition of Done**: Files committed; README note points to `specs/001-auth-onboarding/quickstart.md`
- **Testing Requirements**: Manual — `pnpm install` succeeds with stub packages

### T002 — Shared TypeScript/ESLint config package
- [ ] T002 [P] Create shared TS/ESLint baselines in `packages/config/`
- **Priority**: P0
- **Dependencies**: T001
- **Complexity**: S
- **Description**: Base `tsconfig` and ESLint flat/config export for Node and React Native consumers.
- **Acceptance Criteria**:
  - `packages/config/tsconfig.base.json` exists
  - Documented how apps extend it
- **Definition of Done**: At least one consumer package references the base config
- **Testing Requirements**: `tsc --showConfig` in a stub package resolves without error

### T003 — Local Postgres + Redis Compose
- [ ] T003 [P] Add local infra compose in `infra/docker-compose.yml`
- **Priority**: P0
- **Dependencies**: None
- **Complexity**: XS
- **Description**: Postgres 16 + Redis 7 with named volumes and documented ports.
- **Acceptance Criteria**:
  - `docker compose -f infra/docker-compose.yml up -d` starts both
  - Credentials documented in `infra/.env.example` (no secrets committed)
- **Definition of Done**: Compose healthy; quickstart cross-link updated if needed
- **Testing Requirements**: Manual connectivity check to 5432 and 6379

### T004 — Scaffold NestJS API service
- [ ] T004 Scaffold NestJS app in `services/api/`
- **Priority**: P0
- **Dependencies**: T001, T002
- **Complexity**: S
- **Description**: NestJS TypeScript app with module root, env loading skeleton, and `pnpm --filter api` scripts.
- **Acceptance Criteria**:
  - `pnpm --filter api start:dev` boots
  - Health placeholder route returns 200
- **Definition of Done**: Service listed in workspace; `.env.example` present
- **Testing Requirements**: Smoke boot test or script asserting process starts

### T005 — Scaffold Expo mobile app
- [ ] T005 [P] Scaffold Expo TypeScript app in `apps/mobile/`
- **Priority**: P0
- **Dependencies**: T001, T002
- **Complexity**: S
- **Description**: Expo app (iOS/Android/Web capable) with empty navigation root.
- **Acceptance Criteria**:
  - `pnpm --filter mobile start` launches Expo
  - Placeholder home screen renders
- **Definition of Done**: App in workspace; API base URL env placeholder exists
- **Testing Requirements**: Manual render on one platform simulator/web

### T006 — Design tokens package
- [ ] T006 [P] Add Constitution color/space/type tokens in `packages/ui/src/tokens.ts`
- **Priority**: P0
- **Dependencies**: T001, T002
- **Complexity**: S
- **Description**: Encode brand teal, warm canvas, spacing scale, radii, type sizes from `sp/constitution/02-brand-identity.md` and `03-design-system.md`.
- **Acceptance Criteria**:
  - Tokens export CSS-variable-compatible or RN theme object
  - No purple/neon values
- **Definition of Done**: Tokens importable from `@commucircle/ui` (or local alias)
- **Testing Requirements**: Unit assert key token values match constitution hex list

### T007 — Domain package scaffold
- [ ] T007 [P] Scaffold shared domain package in `packages/domain/`
- **Priority**: P0
- **Dependencies**: T001, T002
- **Complexity**: XS
- **Description**: Empty package ready for Zod schemas and onboarding state machine.
- **Acceptance Criteria**: Package builds; exports barrel file
- **Definition of Done**: Referenced from api and mobile tsconfig paths
- **Testing Requirements**: `pnpm --filter domain build` succeeds

### T008 — API client package scaffold
- [ ] T008 [P] Scaffold typed API client package in `packages/api-client/`
- **Priority**: P0
- **Dependencies**: T001, T002
- **Complexity**: XS
- **Description**: Placeholder client that will wrap OpenAPI operations.
- **Acceptance Criteria**: Package builds; `createClient(baseUrl)` stub exists
- **Definition of Done**: Mobile can import stub without runtime crash
- **Testing Requirements**: Unit test stub constructor

**Checkpoint**: Workspaces, compose, api/mobile shells, ui/domain/api-client packages exist.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared platform capabilities required by all user stories.  
**⚠️ CRITICAL**: No US implementation until this phase completes.

### T009 — Database migration tooling
- [ ] T009 Configure migration tooling in `services/api/` (e.g. Prisma/Drizzle/Knex — pick one per plan)
- **Priority**: P0
- **Dependencies**: T003, T004
- **Complexity**: S
- **Description**: Wire DATABASE_URL; empty initial migration pipeline; document `migration:run`.
- **Acceptance Criteria**:
  - `pnpm --filter api migration:run` works against local Postgres
  - Migration history table created
- **Definition of Done**: Documented in quickstart
- **Testing Requirements**: CI-able command documented; local run verified

### T010 — Migrate accounts + profiles
- [ ] T010 Create migration for `accounts` and `profiles` per `data-model.md`
- **Priority**: P0
- **Dependencies**: T009
- **Complexity**: S
- **Description**: Tables, citext email unique, onboarding_state check, profile FK.
- **Acceptance Criteria**:
  - Constraints match data-model
  - Partial unique index ready for phone when column present
- **Definition of Done**: Migration applied on clean DB
- **Testing Requirements**: Integration test asserts table/constraint existence

### T011 — Migrate sessions + refresh_tokens
- [ ] T011 [P] Create migration for `sessions` and `refresh_tokens`
- **Priority**: P0
- **Dependencies**: T010
- **Complexity**: S
- **Description**: Session + refresh token hash unique + family_id columns/indexes.
- **Acceptance Criteria**: Schema matches data-model; FKs to accounts
- **Definition of Done**: Migration applied
- **Testing Requirements**: Schema assertion test

### T012 — Migrate verification_challenges
- [ ] T012 [P] Create migration for `verification_challenges`
- **Priority**: P0
- **Dependencies**: T010
- **Complexity**: S
- **Description**: Purpose check, code_hash, attempts, expiry fields.
- **Acceptance Criteria**: Matches data-model purpose enum values
- **Definition of Done**: Migration applied
- **Testing Requirements**: Schema assertion test

### T013 — Migrate devices, consents, security_events
- [ ] T013 [P] Create migration for `trusted_devices`, `consent_acknowledgements`, `security_events`
- **Priority**: P0
- **Dependencies**: T010
- **Complexity**: S
- **Description**: Remaining Epic 01 tables + indexes.
- **Acceptance Criteria**: All three tables exist with documented constraints
- **Definition of Done**: Migration applied; optional outbox deferred to T014
- **Testing Requirements**: Schema assertion test

### T014 — Migrate outbox_messages
- [ ] T014 [P] Create migration for `outbox_messages`
- **Priority**: P0
- **Dependencies**: T009
- **Complexity**: XS
- **Description**: Reliable email/SMS dispatch table.
- **Acceptance Criteria**: status/attempts/available_at columns present
- **Definition of Done**: Migration applied
- **Testing Requirements**: Schema assertion test

### T015 — Error envelope filter
- [ ] T015 Implement Constitution error envelope in `services/api/src/common/filters/error-envelope.filter.ts`
- **Priority**: P0
- **Dependencies**: T004
- **Complexity**: S
- **Description**: Map exceptions to `{ error: { code, message, details, request_id } }`.
- **Acceptance Criteria**:
  - Unknown errors become safe 500 messages
  - Domain errors preserve stable `code`
- **Definition of Done**: Used globally in Nest bootstrap
- **Testing Requirements**: Unit tests for 400/401/500 mapping

### T016 — Request ID middleware
- [ ] T016 [P] Add request ID middleware in `services/api/src/common/middleware/request-id.middleware.ts`
- **Priority**: P0
- **Dependencies**: T004
- **Complexity**: XS
- **Description**: Accept/propagate `X-Request-Id`; attach to logs and error envelope.
- **Acceptance Criteria**: Response includes request id; generated if missing
- **Definition of Done**: Wired in app module
- **Testing Requirements**: Integration asserts header round-trip

### T017 — Redis module
- [ ] T017 [P] Add Redis client module in `services/api/src/modules/rate-limit/`
- **Priority**: P0
- **Dependencies**: T003, T004
- **Complexity**: S
- **Description**: Connect via REDIS_URL; health ping helper.
- **Acceptance Criteria**: App boots if Redis up; clear error if down in prod mode
- **Definition of Done**: Injectable Redis client available
- **Testing Requirements**: Unit mock + optional integration ping

### T018 — Rate limit guard skeleton
- [ ] T018 Implement reusable rate-limit guard in `services/api/src/modules/rate-limit/rate-limit.guard.ts`
- **Priority**: P0
- **Dependencies**: T017
- **Complexity**: S
- **Description**: Decorator-configurable limits; 429 + Retry-After.
- **Acceptance Criteria**: Exceeding limit returns 429 with Constitution error shape
- **Definition of Done**: Documented usage example on a sample route
- **Testing Requirements**: Integration test with fake Redis or ioredis-mock

### T019 — Password hasher (Argon2id)
- [ ] T019 [P] Implement Argon2id hasher in `services/api/src/modules/identity/password.hasher.ts`
- **Priority**: P0
- **Dependencies**: T004
- **Complexity**: S
- **Description**: hash + verify methods; parameters documented.
- **Acceptance Criteria**: verify(hash, plain) works; never returns plain password
- **Definition of Done**: Injectable provider registered in Identity module stub
- **Testing Requirements**: Unit tests hash/verify + reject wrong password

### T020 — JWT access token service
- [ ] T020 [P] Implement RS256 JWT issue/verify in `services/api/src/modules/session/jwt-access.service.ts`
- **Priority**: P0
- **Dependencies**: T004
- **Complexity**: S
- **Description**: 15m TTL; claims `sub`, `sid`; kid support; keys from env.
- **Acceptance Criteria**:
  - Issued token verifies
  - Expired token rejected
- **Definition of Done**: `.env.example` documents key paths
- **Testing Requirements**: Unit tests issue/verify/expiry

### T021 — Refresh token crypto helpers
- [ ] T021 [P] Implement opaque refresh token generate/hash helpers in `services/api/src/modules/session/refresh-token.crypto.ts`
- **Priority**: P0
- **Dependencies**: T004
- **Complexity**: XS
- **Description**: Secure random token + SHA-256/argon hash for storage (pick one; document).
- **Acceptance Criteria**: Raw token never stored; hash lookup stable
- **Definition of Done**: Pure functions covered by tests
- **Testing Requirements**: Unit tests for uniqueness + hash stability

### T022 — EmailSender port + console adapter
- [ ] T022 [P] Define `EmailSender` port + console/outbox adapter in `services/api/src/modules/notification/`
- **Priority**: P0
- **Dependencies**: T014
- **Complexity**: S
- **Description**: `sendOtp` / `sendSecurityNotice`; console adapter writes to outbox/logs for dev.
- **Acceptance Criteria**: Domain code depends only on port interface
- **Definition of Done**: Provider binding via env `EMAIL_ADAPTER=console`
- **Testing Requirements**: Unit test console adapter records payload without OTP in analytics fields

### T023 — SmsSender port + console adapter
- [ ] T023 [P] Define `SmsSender` port + console adapter in `services/api/src/modules/notification/`
- **Priority**: P0
- **Dependencies**: T014
- **Complexity**: S
- **Description**: `sendOtp` for E.164 destinations; console adapter for local.
- **Acceptance Criteria**: Port-only dependency from Verification module
- **Definition of Done**: `SMS_ADAPTER=console` default in dev
- **Testing Requirements**: Unit test adapter invocation

### T024 — Auth JWT guard
- [ ] T024 Implement bearer JWT AuthGuard in `services/api/src/common/guards/jwt-auth.guard.ts`
- **Priority**: P0
- **Dependencies**: T020
- **Complexity**: S
- **Description**: Protect routes; attach account id + session id to request.
- **Acceptance Criteria**: Missing/invalid token → 401 envelope
- **Definition of Done**: Usable as `@UseGuards(JwtAuthGuard)`
- **Testing Requirements**: Unit/guard tests for valid/invalid tokens

### T025 — Domain Zod: credentials fields
- [ ] T025 [P] Add Zod schemas for email/password/displayName/OTP/phone in `packages/domain/src/auth-schemas.ts`
- **Priority**: P0
- **Dependencies**: T007
- **Complexity**: S
- **Description**: Encode PR-* and OTP-* and field rules from spec.
- **Acceptance Criteria**: Invalid password/OTP rejected with stable issue codes
- **Definition of Done**: Exported from domain barrel
- **Testing Requirements**: Table-driven unit tests for each rule

### T026 — Onboarding state machine
- [ ] T026 [P] Implement onboarding transitions in `packages/domain/src/onboarding-state.ts`
- **Priority**: P0
- **Dependencies**: T007
- **Complexity**: S
- **Description**: `started → email_verified → phone_verified → completed` with illegal transition errors.
- **Acceptance Criteria**: Only forward legal transitions allowed
- **Definition of Done**: Pure functions; no I/O
- **Testing Requirements**: Unit tests all legal + illegal transitions

### T027 — UI primitives: Screen, TextField, Button, StickyFooter
- [ ] T027 [P] Build base UI primitives in `packages/ui/src/components/`
- **Priority**: P0
- **Dependencies**: T006
- **Complexity**: S
- **Description**: Mobile-first primitives using tokens; labels not placeholder-only.
- **Acceptance Criteria**:
  - Button min height 48
  - TextField always shows label
- **Definition of Done**: Story/example or simple export demo
- **Testing Requirements**: Component tests for label association + a11y role

### T028 — UI primitives: PasswordField, OtpField, FieldError
- [ ] T028 [P] Build PasswordField/OtpField/FieldError in `packages/ui/src/components/`
- **Priority**: P0
- **Dependencies**: T006, T027
- **Complexity**: S
- **Description**: Show/hide password; 6-digit OTP with paste; error text.
- **Acceptance Criteria**: Paste into OTP accepted; password toggle named accessibly
- **Definition of Done**: Exported from UI package
- **Testing Requirements**: Component tests paste + toggle a11y name

### T029 — UI primitives: EmptyState, Banner, ConsentRow
- [ ] T029 [P] Build EmptyState/Banner/ConsentRow in `packages/ui/src/components/`
- **Priority**: P0
- **Dependencies**: T006, T027
- **Complexity**: S
- **Description**: Calm empty/ready and consent row patterns.
- **Acceptance Criteria**: EmptyState supports title/body/primary CTA props
- **Definition of Done**: Exported from UI package
- **Testing Requirements**: Render tests for required props

### T030 — Client secure session store skeleton
- [ ] T030 Create session storage module in `apps/mobile/src/lib/session/secure-session.ts`
- **Priority**: P0
- **Dependencies**: T005
- **Complexity**: S
- **Description**: API to save/load/clear refresh token in secure store; access token memory-only.
- **Acceptance Criteria**:
  - Access token not persisted to disk
  - clear() removes refresh
- **Definition of Done**: Unit-tested with mocked SecureStore
- **Testing Requirements**: Unit tests save/load/clear

### T031 — API client HTTP base + error parse
- [ ] T031 Implement fetch base + error envelope parser in `packages/api-client/src/http.ts`
- **Priority**: P0
- **Dependencies**: T008
- **Complexity**: S
- **Description**: JSON calls; map error envelope; attach bearer when provided.
- **Acceptance Criteria**: Parses Constitution error shape into typed error
- **Definition of Done**: Used by future operation modules
- **Testing Requirements**: Unit tests success + error envelope parsing

### T032 — Seed consent catalog versions
- [ ] T032 Seed required consent versions (`terms`/`privacy` v1) via migration or seed script in `services/api/`
- **Priority**: P0
- **Dependencies**: T013
- **Complexity**: XS
- **Description**: Ensure required consent codes/versions exist for completion checks.
- **Acceptance Criteria**: Seed idempotent
- **Definition of Done**: Documented seed command
- **Testing Requirements**: Integration asserts seed rows exist

**Checkpoint**: Foundation ready — user story implementation can begin.

---

## Phase 3: User Story 1 — Create Account Simply (P1) 🎯 MVP

**Goal**: Register → limited session → next step verify email.  
**Independent Test**: New user registers and reaches verify-email state via API + Welcome→Signup UI.

### T033 — RegisterAccount domain service
- [ ] T033 [US1] Implement register service in `services/api/src/modules/identity/register-account.service.ts`
- **Priority**: P1
- **Dependencies**: T010, T019, T025, T026
- **Complexity**: S
- **Description**: Validate input; hash password; create account+profile; state `started`.
- **Acceptance Criteria**:
  - Duplicate email handled without leaking extra data in message beyond plan
  - Display name persisted
- **Definition of Done**: Service covered by unit tests with repo mocked
- **Testing Requirements**: Unit tests success + duplicate email

### T034 — POST /v1/auth/register endpoint
- [ ] T034 [US1] Add register controller/DTO in `services/api/src/modules/identity/auth.controller.ts`
- **Priority**: P1
- **Dependencies**: T033, T015, T018
- **Complexity**: S
- **Description**: OpenAPI-compliant register; rate limited; Idempotency-Key support basic.
- **Acceptance Criteria**: 201 returns session payload shape (tokens may be stubbed until T035)
- **Definition of Done**: Matches `contracts/openapi.yaml` register path
- **Testing Requirements**: Integration test 201 + 400 validation

### T035 — Issue session on register
- [ ] T035 [US1] Wire session issuance after register in `services/api/src/modules/session/issue-session.service.ts`
- **Priority**: P1
- **Dependencies**: T011, T020, T021, T034
- **Complexity**: S
- **Description**: Create session + refresh row; return access+refresh+me.
- **Acceptance Criteria**: Response includes `me.onboardingState=started` and `nextStep=verify_email`
- **Definition of Done**: End-to-end register returns usable tokens
- **Testing Requirements**: Integration test tokens verify via JWT service

### T036 — GET /v1/me endpoint
- [ ] T036 [P] [US1] Implement GET `/v1/me` in `services/api/src/modules/identity/me.controller.ts`
- **Priority**: P1
- **Dependencies**: T024, T026, T010
- **Complexity**: S
- **Description**: Return me payload with nextStep computation.
- **Acceptance Criteria**: Protected; returns correct nextStep for `started`
- **Definition of Done**: OpenAPI-aligned
- **Testing Requirements**: Integration with auth header

### T037 — Welcome screen UI
- [ ] T037 [P] [US1] Build Welcome screen in `apps/mobile/src/features/auth/welcome/WelcomeScreen.tsx`
- **Priority**: P1
- **Dependencies**: T027, T029, T005
- **Complexity**: S
- **Description**: Calm brand entry; Create account / Sign in only.
- **Acceptance Criteria**: One composition; no promo clutter; thumb CTAs
- **Definition of Done**: Navigable from app root when signed out
- **Testing Requirements**: Component test asserts two primary actions present

### T038 — Sign-up email step UI
- [ ] T038 [P] [US1] Build email step in `apps/mobile/src/features/auth/sign-up/SignUpEmailScreen.tsx`
- **Priority**: P1
- **Dependencies**: T027, T025
- **Complexity**: XS
- **Description**: Single-field step with why-copy for email.
- **Acceptance Criteria**: Inline validation; input preserved on error
- **Definition of Done**: Navigates to password step with email param/state
- **Testing Requirements**: Validation component tests

### T039 — Sign-up password step UI
- [ ] T039 [P] [US1] Build password step in `apps/mobile/src/features/auth/sign-up/SignUpPasswordScreen.tsx`
- **Priority**: P1
- **Dependencies**: T028, T025
- **Complexity**: S
- **Description**: Password + confirm; gentle rule hints; show/hide.
- **Acceptance Criteria**: PR rules enforced client-side before continue
- **Definition of Done**: Navigates to display name step
- **Testing Requirements**: Component tests mismatch + weak password

### T040 — Sign-up display name + submit
- [ ] T040 [US1] Build display name step + register call in `apps/mobile/src/features/auth/sign-up/SignUpNameScreen.tsx`
- **Priority**: P1
- **Dependencies**: T038, T039, T031, T034, T035, T030
- **Complexity**: S
- **Description**: Submit register; store session; route by nextStep.
- **Acceptance Criteria**:
  - Success lands on verify-email route
  - Button loading prevents double submit
- **Definition of Done**: Manual happy path works against local API
- **Testing Requirements**: Integration/UI test with mocked API client

### T041 — US1 non-enumeration + rate limit hardening
- [ ] T041 [US1] Align duplicate-email UX/API messaging + register rate limit in identity/auth modules
- **Priority**: P1
- **Dependencies**: T034, T018
- **Complexity**: S
- **Description**: Ensure signup conflict guidance matches spec (sign-in/forgot paths) without extra enumeration.
- **Acceptance Criteria**: Documented expected client copy; 429 under abuse
- **Definition of Done**: Spec acceptance scenarios 3–4 covered by tests
- **Testing Requirements**: Integration tests for 409/429 paths

**US1 Checkpoint**: Register API + stepped signup UI → limited session → verify-email entry.

---

## Phase 4: User Story 2 — Verify Email (P1)

**Goal**: Email OTP issue/confirm; progress to phone step.  
**Independent Test**: Limited user verifies email; `/me` shows `email_verified`.

### T042 — Issue email OTP service
- [ ] T042 [US2] Implement issue email OTP in `services/api/src/modules/verification/issue-email-otp.service.ts`
- **Priority**: P1
- **Dependencies**: T012, T022, T025, T018
- **Complexity**: S
- **Description**: Create challenge; hash code; send via EmailSender; invalidate prior active.
- **Acceptance Criteria**: OTP-001–005 rules enforced; destination masked in response
- **Definition of Done**: Dev mode exposes code only via secure dev channel/logs policy
- **Testing Requirements**: Unit/integration issue + resend invalidation

### T043 — Confirm email OTP service + route
- [ ] T043 [US2] Implement confirm email OTP + routes in `services/api/src/modules/verification/`
- **Priority**: P1
- **Dependencies**: T042, T026, T024
- **Complexity**: S
- **Description**: Verify attempts/expiry; set email_verified_at; transition state.
- **Acceptance Criteria**: Wrong/expired codes handled; success updates `/me.nextStep`
- **Definition of Done**: POST issue + confirm match OpenAPI
- **Testing Requirements**: Integration matrix: ok/wrong/expired/max attempts

### T044 — Patch unverified email
- [ ] T044 [P] [US2] Implement PATCH `/v1/me/email` for unverified correction
- **Priority**: P1
- **Dependencies**: T036, T025
- **Complexity**: S
- **Description**: Allow email change only if unverified; reset verification.
- **Acceptance Criteria**: Verified email cannot use this path
- **Definition of Done**: OpenAPI-aligned
- **Testing Requirements**: Integration tests allowed vs forbidden

### T045 — Verify email screen UI
- [ ] T045 [US2] Build VerifyEmail screen in `apps/mobile/src/features/auth/verify-email/VerifyEmailScreen.tsx`
- **Priority**: P1
- **Dependencies**: T028, T031, T042, T043
- **Complexity**: S
- **Description**: OTP entry, resend cooldown UI, why-copy, optional change email entry.
- **Acceptance Criteria**: Paste works; calm errors; primary CTA thumb-reachable
- **Definition of Done**: Wired in auth navigator for `nextStep=verify_email`
- **Testing Requirements**: Component tests resend disabled during cooldown

**US2 Checkpoint**: Email verification complete end-to-end.

---

## Phase 5: User Story 3 — Verify Phone (P1)

**Goal**: Phone collect + SMS OTP; uniqueness enforced.  
**Independent Test**: Email-verified user verifies unique phone.

### T046 — Issue phone OTP service
- [ ] T046 [US3] Implement issue phone OTP in `services/api/src/modules/verification/issue-phone-otp.service.ts`
- **Priority**: P1
- **Dependencies**: T012, T023, T025, T018, T043
- **Complexity**: S
- **Description**: Require email verified; set pending phone; SMS OTP; reject phone in use.
- **Acceptance Criteria**: 409 when phone owned; why not required in API but client shows why
- **Definition of Done**: OpenAPI phone verification start
- **Testing Requirements**: Integration unique violation + success issue

### T047 — Confirm phone OTP service + route
- [ ] T047 [US3] Implement confirm phone OTP in `services/api/src/modules/verification/`
- **Priority**: P1
- **Dependencies**: T046, T026
- **Complexity**: S
- **Description**: Bind phone_e164; set phone_verified_at; transition state.
- **Acceptance Criteria**: State becomes `phone_verified`; nextStep consents/none per rules
- **Definition of Done**: OpenAPI confirm path
- **Testing Requirements**: Integration ok/wrong/expired

### T048 — Verify phone screens UI
- [ ] T048 [US3] Build phone + OTP screens in `apps/mobile/src/features/auth/verify-phone/`
- **Priority**: P1
- **Dependencies**: T027, T028, T046, T047
- **Complexity**: S
- **Description**: Country code + number step with why-copy; OTP step.
- **Acceptance Criteria**: E.164 constructed correctly; one job per screen
- **Definition of Done**: Navigator routes `nextStep=verify_phone`
- **Testing Requirements**: Component validation tests + mocked confirm success

**US3 Checkpoint**: Phone verification complete end-to-end.

---

## Phase 6: User Story 4 — Sign In Habitually (P1)

**Goal**: Login with Remember Me; route by onboarding state.  
**Independent Test**: Existing user signs in ≤30s path; remember-me lifetime flag stored.

### T049 — Authenticate password service
- [ ] T049 [US4] Implement login credential check in `services/api/src/modules/identity/authenticate.service.ts`
- **Priority**: P1
- **Dependencies**: T019, T010
- **Complexity**: S
- **Description**: Generic invalid credentials error; timing-safe verify.
- **Acceptance Criteria**: No email enumeration in message
- **Definition of Done**: Unit tested
- **Testing Requirements**: Unit success/failure

### T050 — POST /v1/auth/login
- [ ] T050 [US4] Add login endpoint issuing session with rememberMe lifetimes
- **Priority**: P1
- **Dependencies**: T049, T035, T018
- **Complexity**: S
- **Description**: 24h vs 30d refresh expiry per FR-027.
- **Acceptance Criteria**: rememberMe true/false sets refresh expires_at correctly
- **Definition of Done**: OpenAPI login path
- **Testing Requirements**: Integration asserts expiry windows

### T051 — Sign-in screen UI
- [ ] T051 [US4] Build SignIn screen in `apps/mobile/src/features/auth/sign-in/SignInScreen.tsx`
- **Priority**: P1
- **Dependencies**: T027, T028, T050, T030
- **Complexity**: S
- **Description**: Email/password/Remember Me; link to Forgot password; store session.
- **Acceptance Criteria**: Routes by `me.nextStep` after login
- **Definition of Done**: Reachable from Welcome
- **Testing Requirements**: Component + mocked login routing tests

### T052 — Auth bootstrap router
- [ ] T052 [US4] Implement cold-start auth router in `apps/mobile/src/features/auth/routing/AuthRoot.tsx`
- **Priority**: P1
- **Dependencies**: T030, T036, T037, T051
- **Complexity**: S
- **Description**: On launch, if refresh present try restore; else Welcome; route nextStep.
- **Acceptance Criteria**: Incomplete users never see Completed ready by mistake
- **Definition of Done**: Default app entry uses AuthRoot
- **Testing Requirements**: Unit tests for state→route map

**US4 Checkpoint**: Habitual sign-in + correct limited/complete routing.

---

## Phase 7: User Story 5 — Sign Out Cleanly (P2)

**Goal**: Logout revokes current refresh; UI returns to Welcome.  
**Independent Test**: After logout, protected calls 401; welcome shown.

### T053 — POST /v1/auth/logout
- [ ] T053 [US5] Implement logout revoke current session in `services/api/src/modules/session/`
- **Priority**: P2
- **Dependencies**: T024, T011
- **Complexity**: XS
- **Description**: Revoke session + refresh tokens for `sid`.
- **Acceptance Criteria**: Refresh after logout fails
- **Definition of Done**: OpenAPI 204
- **Testing Requirements**: Integration logout then refresh → 401

### T054 — Client sign-out action
- [ ] T054 [US5] Implement sign-out in `apps/mobile/src/features/auth/session/signOut.ts` + settings entry point
- **Priority**: P2
- **Dependencies**: T053, T030, T037
- **Complexity**: XS
- **Description**: Call API; clear secure store; navigate Welcome.
- **Acceptance Criteria**: Remember Me does not persist after sign-out
- **Definition of Done**: User-visible Sign out control available in limited settings/profile stub
- **Testing Requirements**: Unit test clear store invoked even if API fails (local clear still happens)

**US5 Checkpoint**: Clean logout.

---

## Phase 8: User Story 6 — Forgot Password / Reset (P2)

**Goal**: Reset via email OTP; revoke all sessions.  
**Independent Test**: Reset password; old password and old refresh fail.

### T055 — Forgot password request
- [ ] T055 [US6] Implement POST `/v1/auth/password/forgot` non-enumerating
- **Priority**: P2
- **Dependencies**: T012, T022, T018
- **Complexity**: S
- **Description**: Always 202; send OTP only if account exists.
- **Acceptance Criteria**: Response message identical whether or not email exists
- **Definition of Done**: OpenAPI aligned
- **Testing Requirements**: Integration both existing/missing email same body

### T056 — Password reset confirm
- [ ] T056 [US6] Implement POST `/v1/auth/password/reset` + revoke all sessions
- **Priority**: P2
- **Dependencies**: T055, T019, T025
- **Complexity**: S
- **Description**: Validate OTP; set new password; revoke all families.
- **Acceptance Criteria**: New password ≠ old; sessions dead
- **Definition of Done**: Security event recorded (no secrets)
- **Testing Requirements**: Integration reset + old refresh rejected

### T057 — Forgot password UI flow
- [ ] T057 [US6] Build forgot/reset screens in `apps/mobile/src/features/auth/forgot-password/`
- **Priority**: P2
- **Dependencies**: T055, T056, T028, T029
- **Complexity**: S
- **Description**: Request → calm check email → OTP + new password → sign in.
- **Acceptance Criteria**: Empty/success copy non-enumerating
- **Definition of Done**: Linked from SignIn
- **Testing Requirements**: Component tests validation + navigation

**US6 Checkpoint**: Recovery path complete.

---

## Phase 9: User Story 7 — Session Continuity (P2)

**Goal**: Silent refresh; rotation; replay revoke.  
**Independent Test**: Access expiry refreshes; replayed refresh revokes family.

### T058 — Refresh session service
- [ ] T058 [US7] Implement POST `/v1/auth/refresh` with rotation in `services/api/src/modules/session/refresh-session.service.ts`
- **Priority**: P2
- **Dependencies**: T021, T020, T011
- **Complexity**: M
- **Description**: Validate hash; rotate; reuse detection revokes family.
- **Acceptance Criteria**:
  - Happy refresh returns new tokens
  - Reuse of old refresh revokes family
- **Definition of Done**: OpenAPI refresh path
- **Testing Requirements**: Integration rotation + replay suite (mandatory)

### T059 — Client refresh interceptor
- [ ] T059 [US7] Implement single-flight refresh interceptor in `apps/mobile/src/lib/session/refresh-interceptor.ts`
- **Priority**: P2
- **Dependencies**: T058, T030, T031
- **Complexity**: S
- **Description**: On 401, refresh once; queue others; failure → Welcome session expired.
- **Acceptance Criteria**: No flicker loop; no parallel double refresh storms
- **Definition of Done**: Wired into api-client usage
- **Testing Requirements**: Unit tests single-flight + failure path

### T060 — Revoke-all sessions endpoint
- [ ] T060 [P] [US7] Implement POST `/v1/me/sessions/revoke-all`
- **Priority**: P2
- **Dependencies**: T024, T011
- **Complexity**: XS
- **Description**: Revoke all sessions for account.
- **Acceptance Criteria**: All refresh tokens invalid afterward
- **Definition of Done**: OpenAPI aligned
- **Testing Requirements**: Integration multi-session revoke

**US7 Checkpoint**: Session continuity + replay safety.

---

## Phase 10: User Story 8 — Trusted Device Management (P3)

**Goal**: Trust/list/revoke devices.  
**Independent Test**: Trust device, list, revoke ends sessions.

### T061 — Trust device API
- [ ] T061 [US8] Implement POST `/v1/me/devices` in `services/api/src/modules/device/`
- **Priority**: P3
- **Dependencies**: T013, T024
- **Complexity**: S
- **Description**: Opt-in trust; fingerprint hash; label; bind optional session.
- **Acceptance Criteria**: Never auto-trust; duplicate fingerprint upserts calmly
- **Definition of Done**: Security notice queued (email) on new trust
- **Testing Requirements**: Integration create + email port called

### T062 — List + revoke device API
- [ ] T062 [US8] Implement GET `/v1/me/devices` and DELETE `/v1/me/devices/{id}`
- **Priority**: P3
- **Dependencies**: T061
- **Complexity**: S
- **Description**: List active; revoke sets revoked_at and kills bound sessions.
- **Acceptance Criteria**: Revoked device disappears; sessions dead
- **Definition of Done**: OpenAPI aligned
- **Testing Requirements**: Integration list/revoke

### T063 — Trusted devices UI
- [ ] T063 [US8] Build devices screens in `apps/mobile/src/features/auth/devices/`
- **Priority**: P3
- **Dependencies**: T062, T029, T027
- **Complexity**: S
- **Description**: Skippable trust prompt; list; revoke confirm dialog.
- **Acceptance Criteria**: Empty state per spec; opt-in only
- **Definition of Done**: Reachable from settings stub
- **Testing Requirements**: Component tests empty + revoke confirm

**US8 Checkpoint**: Device trust management complete.

---

## Phase 11: User Story 9 — Consent & Readiness (P2)

**Goal**: Accept consents; mark onboarding completed; ready empty state.  
**Independent Test**: Phone-verified user completes consents → `completed` + ready UI.

### T064 — Accept consents API
- [ ] T064 [US9] Implement POST `/v1/me/consents` completing onboarding when eligible
- **Priority**: P2
- **Dependencies**: T032, T026, T047
- **Complexity**: S
- **Description**: Record acceptances; transition to `completed` only if phone verified.
- **Acceptance Criteria**: Incomplete verification cannot complete; returns nextStep none when done
- **Definition of Done**: OpenAPI aligned
- **Testing Requirements**: Integration success + premature reject

### T065 — Consent screen UI
- [ ] T065 [US9] Build consent screen in `apps/mobile/src/features/auth/consent/ConsentScreen.tsx`
- **Priority**: P2
- **Dependencies**: T064, T029
- **Complexity**: XS
- **Description**: Required terms/privacy acknowledgements; no dark-pattern prechecked marketing.
- **Acceptance Criteria**: Cannot continue without required accepts
- **Definition of Done**: Routed for `nextStep=accept_consents`
- **Testing Requirements**: Component test blocks continue until checked

### T066 — Ready / empty handoff screen
- [ ] T066 [US9] Build Ready screen in `apps/mobile/src/features/auth/ready/ReadyScreen.tsx`
- **Priority**: P2
- **Dependencies**: T029, T064
- **Complexity**: XS
- **Description**: Calm “You’re ready” empty state; no fake community data.
- **Acceptance Criteria**: Copy matches epic handoff intent
- **Definition of Done**: Shown when `onboardingState=completed`
- **Testing Requirements**: Render test

**US9 Checkpoint**: Onboarding completion path done.

---

## Phase 12: Polish & Cross-Cutting

**Purpose**: Hardening across stories.

### T067 — Security event audit writes
- [ ] T067 Record security_events for login_failed, refresh_reuse, password_reset, device_trust in `services/api/src/modules/audit/`
- **Priority**: P2
- **Dependencies**: T013, T050, T058, T056, T061
- **Complexity**: S
- **Description**: Append-only events; scrub metadata; no OTP/tokens.
- **Acceptance Criteria**: Events exist for listed actions
- **Definition of Done**: Queryable in DB for support
- **Testing Requirements**: Integration asserts event_code written

### T068 — Contract tests against OpenAPI
- [ ] T068 [P] Add contract tests in `services/api/test/contract/` validating critical auth responses
- **Priority**: P2
- **Dependencies**: T034, T050, T058, T043, T047
- **Complexity**: S
- **Description**: Ensure status/schema alignment for register/login/refresh/verify.
- **Acceptance Criteria**: CI fails on breaking response shape
- **Definition of Done**: Wired in `pnpm --filter api test:contract`
- **Testing Requirements**: Self (contract suite)

### T069 — A11y pass on auth screens
- [ ] T069 [P] Run/fix a11y on Welcome, SignUp, SignIn, OTP, Consent in `apps/mobile/`
- **Priority**: P2
- **Dependencies**: T040, T045, T048, T051, T065
- **Complexity**: S
- **Description**: Labels, roles, contrast tokens, reduced motion respect.
- **Acceptance Criteria**: No critical AA defects on P1 screens
- **Definition of Done**: Checklist note in PR / tasks
- **Testing Requirements**: Automated where possible + manual VoiceOver/TalkBack smoke

### T070 — Performance smoke for login/refresh
- [ ] T070 [P] Add staging/local smoke timing notes + basic k6/artillery script stub in `infra/perf/auth-smoke.js`
- **Priority**: P3
- **Dependencies**: T050, T058
- **Complexity**: S
- **Description**: Script hits login/refresh; document p95 expectations.
- **Acceptance Criteria**: Script runs against local API
- **Definition of Done**: Results template in `infra/perf/README.md`
- **Testing Requirements**: Perf script execution recorded once

### T071 — Quickstart validation pass
- [ ] T071 Execute `specs/001-auth-onboarding/quickstart.md` happy path end-to-end
- **Priority**: P1
- **Dependencies**: T040, T045, T048, T051, T054, T057, T059, T066
- **Complexity**: S
- **Description**: Manual/scripted validation of full epic path on mobile+api.
- **Acceptance Criteria**: All quickstart steps pass; gaps filed as tasks
- **Definition of Done**: Sign-off comment in PR or checklist
- **Testing Requirements**: Manual E2E evidence (screenshots/notes)

### T072 — Constitution G12 never-become self-check
- [ ] T072 Document G12 review in `specs/001-auth-onboarding/checklists/impl-constitution.md`
- **Priority**: P1
- **Dependencies**: T071
- **Complexity**: XS
- **Description**: Confirm no marketplace/feed/dating/dark-pattern drift in shipped UX copy.
- **Acceptance Criteria**: Checklist all checked
- **Definition of Done**: File committed
- **Testing Requirements**: Review-only

---

## Dependencies & Execution Order

### Phase Dependencies

1. **Setup (T001–T008)** → start immediately; parallel where `[P]`
2. **Foundational (T009–T032)** → blocks all US work
3. **US1 (T033–T041)** → MVP first
4. **US2 (T042–T045)** → after US1 session+register
5. **US3 (T046–T048)** → after US2 email verified gate in API
6. **US4 (T049–T052)** → can start API login after T035; UI after Welcome
7. **US5 (T053–T054)** → after sessions exist
8. **US6 (T055–T057)** → after email sender + challenges
9. **US7 (T058–T060)** → after session tables + login
10. **US8 (T061–T063)** → after auth guard + devices migration
11. **US9 (T064–T066)** → after phone verification
12. **Polish (T067–T072)** → after relevant stories

### User Story Independence

| Story | Can demo independently when |
|-------|-----------------------------|
| US1 | Register → limited session → verify-email screen |
| US2 | Verify email on limited account |
| US3 | Verify phone after email |
| US4 | Login existing account |
| US5 | Logout ends session |
| US6 | Reset password path |
| US7 | Refresh + replay tests green |
| US8 | Device trust list/revoke |
| US9 | Consents → Ready |

### Parallel Opportunities

- Setup: T002/T003/T005/T006/T007/T008 in parallel after T001
- Foundational migrations T011–T014 after T010
- Ports T022/T023 parallel; UI T027–T029 parallel after tokens
- After foundation: US4 API (T049) can proceed while US2 UI builds, if register exists
- Polish contract/a11y/perf parallel

---

## Parallel Example: After Foundation

```text
Developer A: T033–T035 (register + session)
Developer B: T027–T029 (UI primitives) if not done
Developer C: T036 (/me) + T025 schemas finalize
```

---

## Implementation Strategy

### MVP First (US1 only)

1. Complete Setup + Foundational  
2. Complete US1 (T033–T041)  
3. **STOP and VALIDATE** Independent Test for US1  
4. Demo limited-account creation

### Incremental Delivery

1. US1 → US2 → US3 → US9 (complete onboarding spine)  
2. US4 + US5 + US7 (daily session habit)  
3. US6 (recovery)  
4. US8 (devices)  
5. Polish T067–T072  

### Suggested MVP Scope

**T001–T041** (Setup + Foundation + US1)

---

## Summary Counts

| Area | Tasks |
|------|-------|
| Setup | T001–T008 (8) |
| Foundational | T009–T032 (24) |
| US1 Create Account | T033–T041 (9) |
| US2 Email | T042–T045 (4) |
| US3 Phone | T046–T048 (3) |
| US4 Sign In | T049–T052 (4) |
| US5 Logout | T053–T054 (2) |
| US6 Forgot Password | T055–T057 (3) |
| US7 Session Continuity | T058–T060 (3) |
| US8 Trusted Devices | T061–T063 (3) |
| US9 Consent & Ready | T064–T066 (3) |
| Polish | T067–T072 (6) |
| **Total** | **72** |

---

## Notes

- Keep PRs to 1–3 tasks max when possible  
- If a task grows past **M**, split before coding  
- Do not implement routes/matching/social login in any task  
- Constitution Design System only — no one-off auth chrome  
