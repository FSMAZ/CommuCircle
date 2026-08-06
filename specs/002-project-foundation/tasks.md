# Tasks: Epic 00 — Project Foundation

**Input**: Design documents from `/specs/002-project-foundation/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md  
**Branch**: `002-project-foundation`  
**Constraint**: Each task 15–60 minutes · independently executable · reviewable · **no code in this document**

## Format

- Checklist: `- [ ] Txxx [P?] [USn?] Action — \`path\``
- Every card includes: **Est**, **Deps**, **DoD**, **Validation**, **Testing**
- `[P]` = parallelizable after its deps are done

## Size guide

| Est | Meaning |
|-----|---------|
| 15m | Tiny file/config |
| 30m | Small scaffold |
| 45–60m | Upper bound — split if larger |

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Workspace truth for Next.js foundation (`apps/web`).

### T001 — Align pnpm workspace globs
- [x] T001 Ensure `pnpm-workspace.yaml` includes `apps/*`, `packages/*`, `services/*`
- **Est**: 15m · **Deps**: —
- **DoD**: File committed-ready; globs match plan
- **Validation**: `pnpm list -r --depth -1` lists workspace roots
- **Testing**: Run `node scripts/validate-workspace.mjs` (update expected names if needed in T003)

### T002 — Root Turbo pipeline stub
- [ ] T002 Add `turbo.json` with `lint`, `typecheck`, `test`, `build` task graph at repo root
- **Est**: 30m · **Deps**: T001
- **DoD**: Turbo config documents dependsOn for build
- **Validation**: `pnpm exec turbo run build --dry-run` succeeds
- **Testing**: Dry-run output lists packages (even if empty scripts)

### T003 — Retire `apps/mobile` stub
- [ ] T003 Remove or archive `apps/mobile/` stub; document rename to `apps/web` in `README.md`
- **Est**: 15m · **Deps**: T001
- **DoD**: No `apps/mobile/package.json`; README states `apps/web` canonical
- **Validation**: `pnpm list -r --depth -1` does not show `mobile`
- **Testing**: `validate-workspace` updated to expect `web` not `mobile`

### T004 — Scaffold `apps/web` package.json
- [ ] T004 Create `apps/web/package.json` name `web` private with placeholder scripts
- **Est**: 15m · **Deps**: T003
- **DoD**: Package resolves in workspace as `web`
- **Validation**: `pnpm --filter web exec node -e "console.log('ok')"`
- **Testing**: Listed in `pnpm list -r --depth -1`

### T005 — [P] Scaffold packages package.json files
- [ ] T005 [P] Ensure `packages/{ui,domain,api-client,config}/package.json` use `@commucircle/*` names
- **Est**: 30m · **Deps**: T001
- **DoD**: Four packages private and named per plan
- **Validation**: `pnpm list -r --depth -1` shows all four
- **Testing**: validate-workspace includes all four

### T006 — [P] Scaffold `services/api` package.json
- [ ] T006 [P] Ensure `services/api/package.json` name `api` private with placeholder scripts
- **Est**: 15m · **Deps**: T001
- **DoD**: `api` filter works
- **Validation**: `pnpm --filter api exec node -e "console.log('ok')"`
- **Testing**: Listed in recursive list

### T007 — Root scripts wiring
- [ ] T007 Wire root `package.json` scripts: `lint`, `typecheck`, `test`, `build`, `format` via turbo/pnpm -r
- **Est**: 30m · **Deps**: T002, T004, T005, T006
- **DoD**: Scripts use `--if-present` or turbo so empty packages don’t fail hard incorrectly
- **Validation**: Each script exits 0 on stubs
- **Testing**: Manual run of all five scripts

### T008 — [P] Root ignore + env examples
- [ ] T008 [P] Verify `.gitignore`, `.dockerignore`; add root `.env.example` with public placeholders only
- **Est**: 20m · **Deps**: —
- **DoD**: No secrets; `.env` ignored
- **Validation**: `git check-ignore .env` true
- **Testing**: Grep repo for accidental secret patterns in examples (none)

**Checkpoint**: Workspace lists `web`, `api`, `@commucircle/*`.

---

## Phase 2: Foundational (Blocking)

**Purpose**: Tooling baselines required by all stories.  
**⚠️ No US work until this phase completes.**

### T009 — Base TypeScript config
- [ ] T009 Create strict `packages/config/tsconfig.base.json`
- **Est**: 30m · **Deps**: T005
- **DoD**: `strict` true; documented extend pattern in `packages/config/README.md`
- **Validation**: JSON parses; comments explain key flags
- **Testing**: N/A unit — consumed by T010+

### T010 — [P] Prettier shared config
- [ ] T010 [P] Add Prettier config + ignore under `packages/config/` (or root re-export)
- **Est**: 20m · **Deps**: T005
- **DoD**: Single prettier source of truth
- **Validation**: `pnpm exec prettier --find-config-path README.md` resolves
- **Testing**: Format dry-run on README

### T011 — ESLint base flat config
- [ ] T011 Add ESLint flat `base` config export in `packages/config/`
- **Est**: 45m · **Deps**: T009
- **DoD**: Export usable by packages; no Next/Nest specifics yet
- **Validation**: Config file loads via `eslint --print-config` on a stub file when wired
- **Testing**: Lint a sample `.ts` stub without errors

### T012 — [P] ESLint Next profile stub
- [ ] T012 [P] Add ESLint `next` profile export in `packages/config/` for App Router
- **Est**: 30m · **Deps**: T011
- **DoD**: Documented for `apps/web` consumption
- **Validation**: Export resolves
- **Testing**: Deferred until Next app exists (T028) — config unit import test if feasible

### T013 — [P] ESLint Nest profile stub
- [ ] T013 [P] Add ESLint `nest` profile export in `packages/config/` for API
- **Est**: 30m · **Deps**: T011
- **DoD**: Documented for `services/api`
- **Validation**: Export resolves
- **Testing**: Deferred to API scaffold lint task

### T014 — Package tsconfig extends for config consumers
- [ ] T014 Add `tsconfig.json` to `packages/domain` and `packages/ui` extending base
- **Est**: 25m · **Deps**: T009, T005
- **DoD**: Both extend `@commucircle/config` or relative base
- **Validation**: `pnpm --filter @commucircle/domain exec tsc --showConfig` works after minimal src
- **Testing**: showConfig includes strict

### T015 — Husky init
- [ ] T015 Initialize Husky in repo root (`.husky/`)
- **Est**: 20m · **Deps**: T007
- **DoD**: `prepare` script enables husky
- **Validation**: `.husky/` exists after install
- **Testing**: Hook directory present

### T016 — lint-staged pre-commit
- [ ] T016 Configure lint-staged + `.husky/pre-commit` for ESLint/Prettier on staged files
- **Est**: 30m · **Deps**: T015, T010, T011
- **DoD**: Pre-commit runs lint-staged
- **Validation**: Documented in README; dry-run lint-staged
- **Testing**: Stage a file and confirm hook invokes (manual)

### T017 — Commitlint
- [ ] T017 Add commitlint config + `.husky/commit-msg` conventional commits
- **Est**: 30m · **Deps**: T015
- **DoD**: Invalid message rejected; types documented in README
- **Validation**: `echo "bad" | pnpm exec commitlint` fails; `feat: ok` passes
- **Testing**: Two commitlint CLI cases above

### T018 — Domain error code constants stub
- [ ] T018 Add `packages/domain/src/error-codes.ts` with shared platform error code strings
- **Est**: 20m · **Deps**: T014
- **DoD**: Exports barrel; no UI imports
- **Validation**: Package builds/typechecks
- **Testing**: Vitest smoke export test (can land with T019)

### T019 — Domain package Vitest smoke
- [ ] T019 Add Vitest config + export smoke test in `packages/domain/`
- **Est**: 30m · **Deps**: T018
- **DoD**: `pnpm --filter @commucircle/domain test` passes
- **Validation**: Turbo/test script includes domain
- **Testing**: Self

### T020 — Env example files for web and api
- [ ] T020 Create `apps/web/.env.example` and `services/api/.env.example` per plan variable table
- **Est**: 20m · **Deps**: T004, T006
- **DoD**: Placeholders only; matches Phase G table
- **Validation**: No real secrets; listed in quickstart
- **Testing**: Manual review checklist

**Checkpoint**: Tooling baselines ready.

---

## Phase 3: US1 — Engineer Bootstraps the Platform (P1)

**Goal**: Clone → install → run web shell + API health.  
**Independent Test**: Quickstart yields web home + `GET /v1/health` → 200.

### T021 — [US1] Scaffold NestJS API minimal app
- [ ] T021 [US1] Scaffold NestJS bootstrap in `services/api/src/main.ts` and `app.module.ts`
- **Est**: 60m · **Deps**: T006, T009, T013
- **DoD**: `pnpm --filter api start` (or `dev`) boots HTTP server
- **Validation**: Process listens on `API_PORT`
- **Testing**: Smoke boot script or e2e hit after T022

### T022 — [US1] Implement GET `/v1/health`
- [ ] T022 [US1] Add health controller matching `specs/002-project-foundation/contracts/openapi.yaml` in `services/api/src/`
- **Est**: 30m · **Deps**: T021
- **DoD**: Returns `status=ok`, `service`, `timestamp`
- **Validation**: curl/fetch 200 locally
- **Testing**: Supertest/Vitest integration for `/v1/health`

### T023 — [US1] Request ID middleware
- [ ] T023 [US1] Add request-id middleware setting `X-Request-Id` in `services/api/src/`
- **Est**: 30m · **Deps**: T021
- **DoD**: Response header present; generated if missing
- **Validation**: curl -D - shows header
- **Testing**: Integration asserts header round-trip

### T024 — [US1] Error envelope filter
- [ ] T024 [US1] Global exception filter emitting Constitution error shape in `services/api/src/`
- **Est**: 45m · **Deps**: T021, T018
- **DoD**: Unknown route/error returns `{ error: { code, message, request_id } }`
- **Validation**: Force 404/500 sample matches contract ErrorResponse
- **Testing**: Integration test error body shape

### T025 — [US1] API typed env loader
- [ ] T025 [US1] Implement env parse in `services/api/src/config/env.ts` (port, log level, cors)
- **Est**: 30m · **Deps**: T020, T021
- **DoD**: Missing invalid port fails fast with clear message
- **Validation**: Boot with bad env exits non-zero
- **Testing**: Unit tests for parser

### T026 — [US1] Docker Compose infra only
- [ ] T026 [US1] Add `infra/docker-compose.yml` Postgres 16 + Redis 7 profile `infra`
- **Est**: 30m · **Deps**: —
- **DoD**: `docker compose -f infra/docker-compose.yml --profile infra up -d` healthy
- **Validation**: Ports reachable
- **Testing**: Manual connectivity; document in quickstart

### T027 — [US1] Init Next.js App Router app
- [ ] T027 [US1] Initialize Next.js (App Router, TS) inside `apps/web/` per plan
- **Est**: 60m · **Deps**: T004, T009, T012
- **DoD**: `pnpm --filter web dev` serves App Router
- **Validation**: Home responds 200
- **Testing**: Playwright deferred to T055; smoke curl OK

### T028 — [US1] Wire web ESLint/TS to config package
- [ ] T028 [US1] Point `apps/web` ESLint + tsconfig at `@commucircle/config`
- **Est**: 30m · **Deps**: T027, T012, T009
- **DoD**: `pnpm --filter web lint` and `typecheck` run
- **Validation**: Clean on scaffold
- **Testing**: CI will re-run; local scripts green

### T029 — [US1] Web public env parser
- [ ] T029 [US1] Add `apps/web/src/lib/env.ts` parsing `NEXT_PUBLIC_*` vars
- **Est**: 30m · **Deps**: T020, T027
- **DoD**: Typed env; documents required public vars
- **Validation**: Invalid enum for APP_ENV throws in dev
- **Testing**: Unit test parser cases

### T030 — [US1] Quickstart validation pass
- [ ] T030 [US1] Execute and update `specs/002-project-foundation/quickstart.md` against real commands
- **Est**: 30m · **Deps**: T022, T027, T026
- **DoD**: Quickstart steps accurate end-to-end
- **Validation**: Fresh follow yields health + web
- **Testing**: Manual E2E evidence note in PR

**US1 Checkpoint**: Engineer bootstrap path works.

---

## Phase 4: US2 — Design System Substrate (P1)

**Goal**: Tokens + primitives; no raw hex in samples.  
**Independent Test**: Sample screen uses only tokens/primitives.

### T031 — [P] [US2] Primitive color tokens
- [ ] T031 [P] [US2] Add color primitives in `packages/ui/src/tokens/color.ts` from Constitution
- **Est**: 30m · **Deps**: T014
- **DoD**: Brand teal, ink, canvas, accent, danger, etc. present; no purple neon
- **Validation**: Values match `sp/constitution/02-brand-identity.md`
- **Testing**: Vitest spot-check key hex values

### T032 — [P] [US2] Space/radius/type tokens
- [ ] T032 [P] [US2] Add `space.ts`, `radius.ts`, `typography.ts` under `packages/ui/src/tokens/`
- **Est**: 30m · **Deps**: T014
- **DoD**: Scales match Constitution
- **Validation**: Exported from tokens barrel
- **Testing**: Vitest asserts space-4 === 16

### T033 — [US2] Semantic token layer
- [ ] T033 [US2] Map primitives → semantic tokens in `packages/ui/src/tokens/semantic.ts`
- **Est**: 30m · **Deps**: T031, T032
- **DoD**: `color-text-primary`, `color-brand`, etc.
- **Validation**: No feature imports primitives directly (document rule)
- **Testing**: Unit map completeness

### T034 — [US2] CSS variables stylesheet
- [ ] T034 [US2] Emit/maintain `packages/ui/src/styles/tokens.css` from tokens
- **Est**: 45m · **Deps**: T033
- **DoD**: `:root` defines CSS variables for semantic tokens
- **Validation**: File lists `--color-*`, `--space-*`
- **Testing**: Snapshot or string includes `--color-brand`

### T035 — [US2] Tailwind config mapped to CSS vars
- [ ] T035 [US2] Configure Tailwind in `apps/web` (and/or shared) reading CSS variables
- **Est**: 45m · **Deps**: T034, T027
- **DoD**: Content globs include `apps/web` + `packages/ui`; breakpoints bp-sm…xl
- **Validation**: Build generates utilities using brand color var
- **Testing**: Build web CSS; grep for expected token usage

### T036 — [US2] ThemeProvider
- [ ] T036 [US2] Implement `ThemeProvider` in `packages/ui/src/theme/theme-provider.tsx` (light only)
- **Est**: 30m · **Deps**: T034
- **DoD**: Sets `data-theme="light"`; imports tokens.css
- **Validation**: Used in root layout (T043)
- **Testing**: RTL render asserts data-theme

### T037 — [P] [US2] Primitive Screen + Stack
- [ ] T037 [P] [US2] Implement `Screen` and `Stack` in `packages/ui/src/components/`
- **Est**: 45m · **Deps**: T033, T036
- **DoD**: Tokenized padding; mobile-first
- **Validation**: Exported from package barrel
- **Testing**: RTL render smoke

### T038 — [P] [US2] Primitive Text + Button
- [ ] T038 [P] [US2] Implement `Text` and `Button` in `packages/ui/src/components/`
- **Est**: 45m · **Deps**: T033
- **DoD**: Button min height 48; variants primary/secondary; a11y role
- **Validation**: No raw hex in component file
- **Testing**: RTL role/name tests

### T039 — [P] [US2] Primitive TextField + FieldError
- [ ] T039 [P] [US2] Implement labeled `TextField` + `FieldError` in `packages/ui/src/components/`
- **Est**: 45m · **Deps**: T033
- **DoD**: Visible label required; not placeholder-only
- **Validation**: A11y label association
- **Testing**: RTL label/input association test

### T040 — [P] [US2] EmptyState + Banner + Skeleton + Spinner
- [ ] T040 [P] [US2] Implement `EmptyState`, `Banner`, `SkeletonBox`, `InlineSpinner` in `packages/ui/src/components/`
- **Est**: 45m · **Deps**: T033
- **DoD**: EmptyState requires title/body/primaryAction props
- **Validation**: TypeScript enforces required props
- **Testing**: RTL EmptyState prop render

### T041 — [US2] Foundation sample composition
- [ ] T041 [US2] Build sample composition in `apps/web/src/features/_foundation/sample-panel.tsx` using only UI primitives
- **Est**: 30m · **Deps**: T037, T038, T040
- **DoD**: No raw brand hex/px in sample file
- **Validation**: ripgrep sample file for `#` hex → none (except comments forbidden)
- **Testing**: Unit render sample

**US2 Checkpoint**: Design system usable.

---

## Phase 5: US3 — App Shell Mobile-First (P1)

**Goal**: Shell layouts, home, 404, loading, responsive.  
**Independent Test**: 375px + 1280px home OK; unknown route EmptyState.

### T042 — [US3] next/font wiring
- [ ] T042 [US3] Wire Source Serif 4, DM Sans, IBM Plex Mono via `next/font` in `apps/web/app/layout.tsx`
- **Est**: 30m · **Deps**: T027, T032
- **DoD**: Fonts applied on `<body>` classes; Constitution roles
- **Validation**: DevTools shows font families
- **Testing**: Manual; optional Playwright font CSS check later

### T043 — [US3] Root layout providers
- [ ] T043 [US3] Compose ThemeProvider + QueryClientProvider in `apps/web/app/layout.tsx`
- **Est**: 30m · **Deps**: T036, T027
- **DoD**: Providers wrap children; metadata title calm
- **Validation**: App boots without provider errors
- **Testing**: Smoke render

### T044 — [US3] Shell route group layout
- [ ] T044 [US3] Add `apps/web/app/(shell)/layout.tsx` with mobile padding + max-width desktop
- **Est**: 30m · **Deps**: T037, T035
- **DoD**: Thumb-friendly content region; single column default
- **Validation**: Visual at 375 and 1280
- **Testing**: Playwright viewport screenshots optional in T055

### T045 — [US3] Shell home page
- [ ] T045 [US3] Implement `apps/web/app/(shell)/page.tsx` rendering foundation sample
- **Est**: 30m · **Deps**: T044, T041
- **DoD**: One job: show foundation readiness; primary CTA present
- **Validation**: 200 OK; no marketing clutter
- **Testing**: Playwright home visible text

### T046 — [US3] Shell loading UI
- [ ] T046 [US3] Add `apps/web/app/(shell)/loading.tsx` using SkeletonBox
- **Est**: 20m · **Deps**: T040, T044
- **DoD**: Skeleton mirrors layout geometry intent
- **Validation**: File exists; uses UI primitive
- **Testing**: Render smoke

### T047 — [US3] not-found EmptyState
- [ ] T047 [US3] Implement `apps/web/app/not-found.tsx` with EmptyState + home CTA
- **Est**: 25m · **Deps**: T040
- **DoD**: Calm copy; one primary action
- **Validation**: Visit `/this-does-not-exist`
- **Testing**: Playwright 404 assertion

### T048 — [US3] Route error boundary
- [ ] T048 [US3] Implement `apps/web/app/(shell)/error.tsx` calm recovery (no stack traces)
- **Est**: 30m · **Deps**: T040
- **DoD**: User-safe Banner; reset action
- **Validation**: Manual throw in dev overlay path documented
- **Testing**: RTL render error UI with mock error

### T049 — [US3] global-error boundary
- [ ] T049 [US3] Implement `apps/web/app/global-error.tsx` fallback
- **Est**: 25m · **Deps**: T048
- **DoD**: Root-level calm failure UI
- **Validation**: File present; types OK
- **Testing**: Lint/typecheck only (hard to e2e)

### T050 — [US3] Document future auth route slots
- [ ] T050 [US3] Add short `apps/web/docs/routing.md` listing reserved auth paths unimplemented
- **Est**: 15m · **Deps**: T045
- **DoD**: Documents non-implementation of auth
- **Validation**: Linked from README
- **Testing**: Doc review

**US3 Checkpoint**: Mobile-first shell complete.

---

## Phase 6: US4 — API Layer One Dialect (P1)

**Goal**: Shared api-client + health consumption + normalized errors.  
**Independent Test**: Client health helper returns data; errors parse envelope.

### T051 — [US4] HTTP base + envelope parser
- [ ] T051 [US4] Implement `packages/api-client/src/http.ts` + `errors.ts` per Constitution envelope
- **Est**: 45m · **Deps**: T005, T018
- **DoD**: Parses `code`, `message`, `request_id`; throws typed ApiError
- **Validation**: Fixture JSON parses
- **Testing**: Vitest table-driven parse tests

### T052 — [US4] createClient factory
- [ ] T052 [US4] Implement `createClient` in `packages/api-client/src/client.ts`
- **Est**: 30m · **Deps**: T051
- **DoD**: Accepts `baseUrl`; optional auth header hook slot unused
- **Validation**: Type exports from barrel
- **Testing**: Unit with mocked fetch

### T053 — [US4] Health API helper
- [ ] T053 [US4] Add `getHealth()` in `packages/api-client/src/platform.ts` for `GET /v1/health`
- **Est**: 20m · **Deps**: T052, T022
- **DoD**: Typed response matches OpenAPI
- **Validation**: Integration against local API
- **Testing**: Mock fetch unit + optional live smoke

### T054 — [US4] Wire health status on foundation home
- [ ] T054 [US4] Call health via api-client from foundation sample (client component or server fetch)
- **Est**: 45m · **Deps**: T053, T045, T029
- **DoD**: Home shows API ok/degraded calmly; uses env base URL
- **Validation**: With API down, calm error Banner not crash
- **Testing**: Component test mocked health success/failure

### T055 — [US4] Playwright smoke home + 404 @ 375px
- [ ] T055 [US4] Add Playwright project in `apps/web` for home + not-found at width 375
- **Est**: 45m · **Deps**: T045, T047
- **DoD**: `pnpm --filter web test:e2e` (or root) passes in CI-able way
- **Validation**: Specs green locally
- **Testing**: Self

**US4 Checkpoint**: One API dialect.

---

## Phase 7: US5 — Quality Gates (P2)

**Goal**: PR cannot merge with lint/type/test failures.  
**Independent Test**: CI workflow exists and fails on broken typecheck.

### T056 — [US5] GitHub Actions CI workflow
- [ ] T056 [US5] Add `.github/workflows/ci.yml`: install → lint → typecheck → test → build
- **Est**: 45m · **Deps**: T007, T028, T019
- **DoD**: Triggers on PR to default branch
- **Validation**: Workflow validates (actionlint optional)
- **Testing**: Push/PR dry or `act` if available; otherwise YAML review + local script parity

### T057 — [US5] pnpm audit step in CI
- [ ] T057 [US5] Add dependency audit step to CI with documented fail policy
- **Est**: 20m · **Deps**: T056
- **DoD**: Audit runs; critical policy documented in workflow comments
- **Validation**: Job log shows audit
- **Testing**: CI run evidence

### T058 — [US5] Intentional typecheck failure doc test
- [ ] T058 [US5] Document in `specs/002-project-foundation/checklists/ci-gates.md` how to verify CI fails on type error
- **Est**: 15m · **Deps**: T056
- **DoD**: Checklist procedure exists
- **Validation**: Reviewer can follow steps
- **Testing**: One-time branch proof optional

### T059 — [US5] Commitlint/README conventional commits section
- [ ] T059 [US5] Ensure README documents commit types + hooks (Husky/Commitlint)
- **Est**: 15m · **Deps**: T017
- **DoD**: New engineer knows commit format
- **Validation**: README section present
- **Testing**: Doc review

**US5 Checkpoint**: Quality gates defined and automated.

---

## Phase 8: US6 — Observability Hooks (P2)

**Goal**: Structured logs + readiness + monitoring notes.  
**Independent Test**: Logs include request_id; `/v1/ready` responds.

### T060 — [US6] Pino logger module
- [ ] T060 [US6] Add Pino logger in `services/api/src/logging/logger.ts`
- **Est**: 30m · **Deps**: T021, T025
- **DoD**: Structured JSON; level from env
- **Validation**: Boot logs JSON line
- **Testing**: Unit logger creates child with request_id

### T061 — [US6] GET `/v1/ready`
- [ ] T061 [US6] Implement readiness endpoint per OpenAPI in `services/api/src/`
- **Est**: 30m · **Deps**: T022
- **DoD**: Returns checks with `skipped` for postgres/redis in Epic 00
- **Validation**: 200 + body shape
- **Testing**: Integration test

### T062 — [US6] Correlate request_id in logs
- [ ] T062 [US6] Bind request_id on logger per request in API middleware
- **Est**: 30m · **Deps**: T023, T060
- **DoD**: Each request log line includes request_id
- **Validation**: Manual request shows correlation
- **Testing**: Integration captures log field (or unit middleware)

### T063 — [US6] Client error reporting hook stub
- [ ] T063 [US6] Add no-op `reportError` interface in `apps/web/src/lib/monitoring.ts`
- **Est**: 20m · **Deps**: T027
- **DoD**: Staging adapter slot commented; no PII
- **Validation**: Imported from global-error optionally
- **Testing**: Unit stub callable

### T064 — [US6] Golden signals doc
- [ ] T064 [US6] Add `infra/ops/golden-signals.md` ownership table (latency/traffic/errors/saturation)
- **Est**: 20m · **Deps**: —
- **DoD**: Linked from quickstart
- **Validation**: File exists
- **Testing**: Doc review

**US6 Checkpoint**: Observability foundation in place.

---

## Phase 9: Polish & Cross-Cutting

### T065 — API Dockerfile
- [ ] T065 Multi-stage `services/api/Dockerfile`
- **Est**: 45m · **Deps**: T021
- **DoD**: Image builds; container serves `/v1/health`
- **Validation**: `docker build` + run curl health
- **Testing**: Manual container smoke

### T066 — [P] Web Dockerfile
- [ ] T066 [P] Multi-stage `apps/web/Dockerfile` (Next standalone)
- **Est**: 45m · **Deps**: T027
- **DoD**: Image builds; home 200
- **Validation**: docker run + curl
- **Testing**: Manual container smoke

### T067 — Compose full profile
- [ ] T067 Extend compose with optional `api`/`web` services profile `full`
- **Est**: 30m · **Deps**: T026, T065, T066
- **DoD**: `--profile full` documented
- **Validation**: Compose config validates
- **Testing**: Optional full bring-up smoke

### T068 — Deployment prep doc
- [ ] T068 Write `infra/ops/deployment.md` env matrix + rollback + no hand-edit prod
- **Est**: 30m · **Deps**: T056
- **DoD**: Staging/production variables listed
- **Validation**: Matches `.env.example` keys
- **Testing**: Doc review

### T069 — UI a11y spot checks
- [ ] T069 [P] Add Testing Library a11y assertions for Button + TextField
- **Est**: 30m · **Deps**: T038, T039
- **DoD**: Tests fail if label/role regress
- **Validation**: `pnpm --filter @commucircle/ui test`
- **Testing**: Self

### T070 — Constitution G12 self-check
- [ ] T070 Complete `specs/002-project-foundation/checklists/impl-constitution.md` G12 never-become
- **Est**: 15m · **Deps**: T045, T054
- **DoD**: All boxes checked; no auth/ride leakage
- **Validation**: Reviewer sign-off
- **Testing**: Review-only

### T071 — Final quickstart + DoD audit
- [ ] T071 Audit Epic 00 Definition of Done in spec against repo; fix doc gaps only
- **Est**: 45m · **Deps**: T030, T056, T061, T067
- **DoD**: Spec DoD items mapped to evidence paths
- **Validation**: Checklist file `checklists/epic00-dod.md` all checked
- **Testing**: Manual audit

---

## Dependencies & Execution Order

```text
Phase 1 Setup → Phase 2 Foundational
    → US1 (bootstrap) → US2 (design system) → US3 (shell)
    → US4 (api client) [needs US1 health + US3 home]
    → US5 (CI) and US6 (observability) can proceed after US1 API exists
    → Polish Docker/CD after US1/US3
```

| Story | Independent demo |
|-------|------------------|
| US1 | install + health + web boot |
| US2 | tokens/primitives sample |
| US3 | home + 404 responsive |
| US4 | api-client health on home |
| US5 | CI workflow green |
| US6 | ready + structured logs |

### Parallel examples

After Foundational:

- A: T021–T025 (API)  
- B: T031–T034 (tokens) once T014 done  
- C: T026 compose  

After US2 primitives: T037–T040 in parallel.

---

## Implementation Strategy

### MVP (US1 only)

T001–T030 → validate quickstart.

### Incremental

1. US1 bootstrap  
2. US2 design system  
3. US3 shell  
4. US4 api-client  
5. US6 observability  
6. US5 CI hardening  
7. Polish Docker/CD  

### Suggested MVP scope

**T001–T030** (Setup + Foundational + US1)

---

## Summary counts

| Phase | IDs | Count |
|-------|-----|-------|
| Setup | T001–T008 | 8 |
| Foundational | T009–T020 | 12 |
| US1 Bootstrap | T021–T030 | 10 |
| US2 Design System | T031–T041 | 11 |
| US3 Shell | T042–T050 | 9 |
| US4 API dialect | T051–T055 | 5 |
| US5 Quality | T056–T059 | 4 |
| US6 Observability | T060–T064 | 5 |
| Polish | T065–T071 | 7 |
| **Total** | **T001–T071** | **71** |

---

## Notes

- Keep PRs to 1–3 tasks  
- Split any task that exceeds 60 minutes  
- Do not implement authentication or rides in any task  
- Client package is `apps/web` / `web` — not Expo `mobile`
