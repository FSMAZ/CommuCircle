# Feature Specification: Epic 00 — Project Foundation

**Feature Branch**: `002-project-foundation`  
**Created**: 2026-08-03  
**Status**: Draft  
**Epic**: 00 — Project Foundation  
**Input**: User description: "We have completed the Project Constitution. Now begin Epic 00 — Project Foundation. Create a COMPLETE specification for building the engineering foundation of CommuCircle. This is NOT authentication and NOT the ride system. It is the permanent engineering foundation every future feature will build upon. Include goals, success criteria, folder/app architecture, mobile-first/responsive/theme/token/font/routing/layout/component/state/API/error/loading/empty/config/env/logging/monitoring strategies, plus security, performance, accessibility, testing, CI/CD, coding standards, naming, and Definition of Done. Do not generate code."

---

## Project Goals

### Why This Epic Exists

CommuCircle must not grow as a pile of feature folders with conflicting patterns. Epic 00 establishes the **permanent engineering platform**: structure, design system substrate, app shell, API client conventions, observability hooks, quality gates, and coding standards that every later epic (including Authentication) MUST reuse.

### Goals

1. Establish a **single monorepo** that cleanly separates apps, shared packages, services, infra, constitution, and specs.
2. Establish a **mobile-first client shell** with intentional desktop adaptation — never desktop-first.
3. Establish a **Design System substrate** (tokens, typography, theme, primitive component contracts) aligned to the Constitution.
4. Establish **shared domain + API client** boundaries so UI never owns business rules or raw HTTP sprawl.
5. Establish **cross-cutting UX patterns**: errors, loading, empty states, layout, routing.
6. Establish **configuration, environments, logging, and monitoring** expectations before production traffic.
7. Establish **testing + CI/CD + Definition of Done** so quality is enforced, not negotiated per PR.
8. Make the next epic able to start without inventing structure.

### Non-Goals

- User authentication, sessions, OTP, trusted devices (Epic 01)
- Routes, matching, circles, messaging, rides
- Marketing website content beyond optional shell hooks
- Choosing every vendor forever (adapters allowed); locking anti-patterns is required
- Full dark mode (deferred unless Constitution amended)
- Microservices extraction

---

## Relationship to Other Work

| Work | Relationship |
|------|----------------|
| Constitution (`sp/constitution/`) | Binding product/engineering DNA — this epic operationalizes it |
| `001-auth-onboarding` | Consumes this foundation; must not redefine tokens, folders, or API error shape |
| Future epics | MUST import UI/domain/api-client patterns from this foundation |

**Sequencing decision (challenged):** Foundation ideally precedes feature epics. Auth work already started as `001`. This Epic 00 spec remains the **canonical structural authority**; any drift in `001` MUST be reconciled to this blueprint when foundation lands.

---

## Assumptions

| # | Assumption | Challenge → Resolution |
|---|------------|-------------------------|
| A1 | One primary client app (mobile-first) with web as adaptation of the same product shell | Separate `apps/web` only if marketing needs diverge; product app stays one codebase |
| A2 | Modular monolith API service under `services/api` | Microservices rejected for foundation stage (over-engineering) |
| A3 | Shared packages: `ui`, `domain`, `api-client`, `config` | Matches Constitution; no additional packages without proven second use |
| A4 | Light, warm theme from Constitution tokens is the default visual system | Dark mode out of scope for Epic 00 |
| A5 | Server state via shared async query/cache pattern; no global app-wide mutable store by default | Avoid premature global state |
| A6 | Versioned HTTP JSON API (`/v1`) with Constitution error envelope | GraphQL deferred |
| A7 | English UI copy first; structure must allow later i18n | No localization packs in Epic 00 |
| A8 | Three environments: local, staging, production | Matches Constitution infra standards |

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Engineer Bootstraps the Platform (Priority: P1)

A new engineer clones the repository, installs dependencies, and runs the documented local foundation (client shell + API shell + shared packages) without tribal knowledge.

**Why this priority**: If the platform cannot start cleanly, every later epic is blocked.

**Independent Test**: Follow foundation quickstart alone; client shell and API health respond locally.

**Acceptance Scenarios**:

1. **Given** a clean machine with documented prerequisites, **When** the engineer follows the foundation quickstart, **Then** install and start commands succeed without undocumented steps.
2. **Given** the monorepo root, **When** they inspect workspace packages, **Then** `mobile`, `api`, `@commucircle/ui`, `@commucircle/domain`, `@commucircle/api-client`, and `@commucircle/config` resolve.
3. **Given** local infra dependencies defined by foundation, **When** they start supporting services as documented, **Then** the API health endpoint responds successfully.

---

### User Story 2 — Design System Substrate Is Usable (Priority: P1)

A product engineer builds a calm screen using only Design System tokens and primitive contracts — without hardcoding colors, spacing, or one-off controls.

**Why this priority**: Constitution forbids duplicated UI and AI-generic chrome.

**Independent Test**: A sample foundation screen (non-feature) renders using tokens/primitives only and passes basic a11y label/contrast checks.

**Acceptance Scenarios**:

1. **Given** the UI package, **When** an engineer imports tokens, **Then** Constitution color/space/type/radius values are available under semantic names.
2. **Given** primitive contracts (Screen, Text, Button, TextField, Stack/spacer), **When** composing a sample screen, **Then** no raw hex/px appear in the feature/sample file.
3. **Given** typography rules, **When** rendering titles and body, **Then** display and UI font roles match the Font Strategy.

---

### User Story 3 — App Shell Routes and Layouts Work Mobile-First (Priority: P1)

A signed-out user opens the client and sees a calm shell with predictable navigation structure and layout regions that adapt intentionally from phone to large screens.

**Why this priority**: All features mount inside this shell.

**Acceptance Scenarios**:

1. **Given** a 375px-wide viewport, **When** the shell loads, **Then** primary interactive targets are thumb-reachable and content is single-column.
2. **Given** a desktop-width viewport, **When** the shell loads, **Then** layout adapts (max width / padding) without stretching components awkwardly.
3. **Given** unknown deep link, **When** routed, **Then** user sees a calm not-found empty state with one primary action (go home).

---

### User Story 4 — API Layer Speaks One Dialect (Priority: P1)

A feature engineer calls the backend through the shared API client and receives normalized success/error results, including request correlation identifiers.

**Why this priority**: Prevents every feature from inventing HTTP and error handling.

**Acceptance Scenarios**:

1. **Given** a successful health/read call, **When** invoked via API client, **Then** typed/normalized data returns without feature-level `fetch` sprawl.
2. **Given** a structured API error, **When** received, **Then** the client surfaces `code`, user-safe `message`, and `request_id`.
3. **Given** network failure, **When** the call fails, **Then** a calm retryable error pattern is available to UI.

---

### User Story 5 — Quality Gates Block Regressions (Priority: P2)

A pull request that violates lint, types, or required tests cannot merge through CI.

**Why this priority**: Standards die without enforcement.

**Acceptance Scenarios**:

1. **Given** a type error in a shared package, **When** CI runs, **Then** the pipeline fails.
2. **Given** lint violations of coding standards, **When** CI runs, **Then** the pipeline fails.
3. **Given** foundation unit tests, **When** CI runs, **Then** they execute and must pass.

---

### User Story 6 — Observability Hooks Exist Before Scale (Priority: P2)

Operators and engineers can correlate a client action to server logs via request id, and foundational metrics/logging conventions are documented and wired at least at stub/minimum level.

**Why this priority**: Retrofitting observability after auth/traffic is expensive and unsafe.

**Acceptance Scenarios**:

1. **Given** an API request, **When** logged, **Then** structured fields include timestamp, level, service, and request_id.
2. **Given** the client, **When** an API error occurs, **Then** request_id is available for support display/logging (not secrets).
3. **Given** monitoring requirements, **When** reviewing foundation docs, **Then** golden signals and alert ownership expectations are defined.

---

### Edge Cases

- Partial install / missing Node version → clear engine error, not cryptic workspace failure
- Offline client → loading/error patterns degrade calmly; no blank white screens
- Token theme missing key → fail loudly in development, safe fallback only if documented
- API timeout → normalized timeout error, retry guidance
- Web adaptation of mobile gestures → hover never required for critical actions
- Package circular import ui↔domain↔api-client → forbidden; CI or lint boundary should catch when feasible
- Env var missing in production → process refuses unsafe boot for secrets; local warns clearly
- Feature team adds one-off button styles → Definition of Done / review rejects

---

## Requirements *(mandatory)*

### Functional Requirements

#### Platform & Folders

- **FR-001**: Repository MUST use a pnpm monorepo with workspaces for `apps/*`, `packages/*`, and `services/*`.
- **FR-002**: Foundation MUST provide the Folder Architecture defined in this spec (directories and ownership rules).
- **FR-003**: Shared UI primitives MUST live in `packages/ui`; feature code MUST compose them, not fork them.
- **FR-004**: Shared pure domain rules MUST live in `packages/domain`.
- **FR-005**: HTTP access from clients MUST go through `packages/api-client` (no ad-hoc clients in features).

#### App Shell

- **FR-006**: Client MUST provide an app shell with routing, layout regions, and a foundation sample/home route.
- **FR-007**: Routing MUST support deep links and a calm not-found path.
- **FR-008**: Layout MUST implement mobile-first breakpoints and max-content width rules from Layout Strategy.
- **FR-009**: Shell MUST reserve clear regions for status/safe-area, content, and primary actions (thumb zone on mobile).

#### Design System Substrate

- **FR-010**: Theme system MUST expose semantic tokens (color, space, radius, typography, elevation) from Constitution values.
- **FR-011**: Components and screens MUST consume semantic tokens — no hard-coded brand hex/px in feature code.
- **FR-012**: Font strategy MUST load/display Constitution font roles (display serif + UI sans + mono for data).
- **FR-013**: Primitive component contracts MUST exist for Screen, Text, Button, TextField, Stack/Spacer, Banner, EmptyState, and InlineSpinner at minimum.

#### Cross-Cutting UX

- **FR-014**: Error handling strategy MUST normalize user-safe messages + stable codes for API and client failures.
- **FR-015**: Loading strategy MUST prefer skeletons for structured content and button-local spinners for actions.
- **FR-016**: Empty state strategy MUST require title, one-sentence body, and one primary action.
- **FR-017**: Reduced-motion preference MUST be honored for foundation transitions.

#### Config, Env, Ops

- **FR-018**: Configuration management MUST separate build-time public config from runtime secrets.
- **FR-019**: Environment strategy MUST define local, staging, and production with distinct API base URLs and log verbosity.
- **FR-020**: Logging strategy MUST use structured logs on the server with request correlation.
- **FR-021**: Monitoring strategy MUST document golden signals and minimum health checks (API health endpoint required).

#### Quality

- **FR-022**: Coding standards and naming conventions in this spec MUST be enforced by lint/typecheck in CI.
- **FR-023**: Testing requirements in this spec MUST have automated coverage for tokens, API client error parsing, and shell not-found route at minimum.
- **FR-024**: CI/CD requirements MUST run install, lint, typecheck, and tests on every PR to the default branch.
- **FR-025**: Security requirements for secrets, TLS-in-transit expectations, and dependency scanning hooks MUST be documented and at least dependency audit runnable in CI.

---

## Folder Architecture

Canonical ownership (challenge: avoid deep nesting and duplicate “components” trees):

```text
apps/
  mobile/                 # Mobile-first product client (+ web adaptation target)
packages/
  ui/                     # Tokens, theme, primitives only
  domain/                 # Pure schemas/rules/state machines
  api-client/             # Transport + normalization
  config/                 # ESLint/TS/prettier baselines
services/
  api/                    # Modular monolith API
  workers/                # Reserved; empty stub OK until needed
infra/
  docker-compose.yml      # Local dependencies
  ci/                     # Pipeline definitions as code (or .github/workflows)
sp/constitution/          # Product DNA (read-only for features)
specs/                    # Feature specs/plans/tasks
history/                  # PHRs + ADRs
scripts/                  # Repo tooling (validation, codegen hooks)
```

**Ownership rules**

- Features live under `apps/mobile/src/features/<feature>/`.
- Cross-feature primitives never live under a feature folder after the second use.
- `services/api/src/modules/<domain>/` for backend capabilities.
- No `utils/misc` dumping grounds — name by capability.

---

## App Architecture

**Client**: Feature-first modules inside a single app shell.

```text
apps/mobile/src/
  app/                    # routing entry, providers
  features/               # vertical features (auth later, etc.)
  lib/                    # session, analytics stubs, env
```

**Server**: Modular monolith by domain module; shared kernel for errors, request id, config.

**Boundaries**

| From → To | Allowed |
|-----------|---------|
| feature → ui/domain/api-client | Yes |
| ui → domain | Only for display-agnostic enums/types if needed; prefer ui stay visual |
| ui → api-client | No |
| domain → api/ui | No |
| api-client → domain | Yes (shared types/schemas) |
| api service → domain package | Yes for shared validation |

---

## Mobile-First Strategy

1. Default designs and acceptance at **320–430px** widths.
2. Primary actions in the **thumb zone** (bottom region).
3. Touch targets ≥ **48×48**.
4. One primary job per screen.
5. Desktop/web is an adaptation of the same flows — not a separate information architecture for Epic 00.
6. No hover-only critical actions.

---

## Responsive Strategy

| Breakpoint token | Min width | Behavior |
|------------------|-----------|----------|
| `bp-sm` | 0 | Single column, page padding 16 |
| `bp-md` | 768 | Increase padding; optional wider content |
| `bp-lg` | 1024 | Center content; max width for reading/action ~720–1120 |
| `bp-xl` | 1440 | Same patterns; no dense newspaper grids |

Rules: reflow/stack — never stretch or compress below type scale. Tables become stacked lists if introduced later.

---

## Theme System

- Single default **light warm** theme object built from semantic tokens.
- Theme provided at app root; components read theme/tokens only.
- No runtime “skin marketplace.”
- Dark mode: **out of scope** (future Constitution amendment + token set).

---

## Design Token Strategy

Layers:

1. **Primitive** — raw values (ink, brand teal, space-4)
2. **Semantic** — intent (`color-text-primary`, `space-section`)
3. **Component** — scoped (`button-height`, `field-radius`)

Rules:

- Feature code may use semantic/component tokens only.
- New tokens require naming by purpose + documentation in the same change.
- Constitution hex/type/radius/space scales are the source values for Epic 00.

---

## Font Strategy

| Role | Family | Use |
|------|--------|-----|
| Display | Source Serif 4 | Brand/screen titles sparingly |
| UI | DM Sans | All functional UI |
| Mono | IBM Plex Mono | Technical/debug data only |

- Self-host preferred; privacy-respecting loading.
- Limit weights: serif 600; sans 400/500/600; mono 400/500.
- No Inter/Roboto/Arial as brand voice.

---

## Routing Strategy

- Declarative route table at app root.
- Named routes for shell: home/sample, not-found, and reserved slots for future auth gates.
- Deep links resolve to named routes; unknown → not-found empty state.
- Navigation state must not require hover.
- Auth gating hooks are **interfaces only** in Epic 00 (actual auth in Epic 01).

---

## Layout Strategy

- `Screen` primitive: safe area, horizontal padding from tokens, vertical rhythm.
- Sticky footer pattern allowed for primary CTA on mobile.
- Avoid card chrome by default (Constitution).
- Desktop: center column with max width; do not add permanent multi-pane dashboards in foundation.

---

## Component Architecture

- **Primitives** in `packages/ui` (visual, a11y, tokens).
- **Patterns** (EmptyState compositions, FormField stacks) in `packages/ui` when reused twice.
- **Features** compose primitives; hold feature-specific wording and orchestration only.
- Public primitive APIs: variants via explicit props; avoid boolean prop explosion.
- Every primitive documents: purpose, variants, a11y notes, DO/DON'T.

Minimum primitive set for Epic 00: Screen, Text, Button, TextField, Stack/Spacer, Banner, EmptyState, InlineSpinner, SkeletonBox.

---

## State Management Strategy

| State type | Approach |
|------------|----------|
| Server/remote | Shared async query cache (fetch, cache, invalidate) |
| Ephemeral UI | Local component state |
| App-wide session | Dedicated module later (Epic 01); Epic 00 provides placeholder interface only |
| Forms | Local state; shared schema validation from domain when applicable |

**Forbidden by default**: global mutable store for everything; prop-drilling through 5+ layers without composition.

---

## API Layer Strategy

- Base URL from environment config.
- Constitution error envelope parsing mandatory.
- Attach/propagate request id header when provided by server.
- Timeout defaults documented; retries only for idempotent GETs with backoff.
- No feature-level raw HTTP.
- Health check route on API for readiness.

---

## Error Handling Strategy

- User-safe messages only in UI.
- Stable machine codes for branching (`NETWORK_ERROR`, `TIMEOUT`, `API_<code>`).
- Preserve user input on recoverable errors.
- Global boundary for unexpected render failures → calm recovery screen.
- Never show stack traces to end users.

---

## Loading Strategy

- Initial shell: minimal splash/skeleton, not blank white.
- Structured pages: skeleton mirroring layout.
- Actions: button-local pending state; stable width; disable double-submit.
- No full-screen blockers for secondary panel loads.

---

## Empty State Strategy

Required elements: title, one sentence, one primary action, optional calm illustration slot.  
Foundation provides EmptyState primitive + not-found and “foundation sample” empties. No humor that undercuts trust.

---

## Configuration Management

- Public config: API base URL, app env name, log level (client-safe).
- Secrets: never in repo; only server env / secret manager.
- Typed config loaders fail fast on missing required server secrets in staging/production.
- Feature flags interface stub allowed; no engagement dark patterns.

---

## Environment Strategy

| Env | Purpose | API | Logs |
|-----|---------|-----|------|
| local | Dev | local URL | verbose |
| staging | Pre-prod validation | staging URL | structured info |
| production | Users | prod URL | structured warn+; scrub PII |

Promotion path: local → staging → production. No direct laptop → production as a process.

---

## Logging Strategy

Server structured fields (minimum): `timestamp`, `level`, `message`/`event_code`, `request_id`, `service`.  
No passwords, tokens, OTP codes.  
Client: minimal diagnostics; no PII in analytics stubs.

---

## Monitoring Strategy

- API `/health` (liveness) required in Epic 00.
- Document readiness vs liveness distinction.
- Golden signals defined for later wiring: latency, traffic, errors, saturation.
- Alerting ownership documented (even if pager integration comes later).
- Foundation CI publishes test results; runtime APM vendor choice may remain adapter-level.

---

## Security Requirements

- No secrets in git; `.env.example` only with placeholders.
- TLS required for non-local environments.
- Dependency vulnerability scan in CI (fail on critical when baseline set).
- Safe defaults for CORS in staging/production (explicit allowlist).
- Security headers expectations documented for any web target.
- Principle of least privilege for infra roles (documented).

---

## Performance Requirements

| Area | Requirement |
|------|-------------|
| Interaction feedback | ≤ 100ms for press state on shell controls |
| Shell first content | Calm skeleton/content without multi-second blank screen on mid-tier device targets |
| JS cost | Foundation sample route avoids heavy optional deps on critical path |
| API health | Health endpoint responds quickly under normal local/staging load |
| Images/fonts | Fonts subset/load without blocking entire shell indefinitely |

---

## Accessibility Requirements

- WCAG 2.2 AA for foundation shell and primitives.
- Visible labels on inputs; focus visible; logical focus order.
- Color not sole indicator.
- Honor `prefers-reduced-motion`.
- Touch targets ≥ 48×48 on interactive primitives.

---

## Testing Requirements

Minimum automated tests in Epic 00:

1. Token semantic values resolve (spot-check Constitution brand/ink/space).
2. API client parses success and error envelopes.
3. Shell not-found route renders EmptyState contract.
4. Domain package smoke (package exports).
5. Lint/typecheck clean in CI.

Manual: quickstart boot on one mobile viewport and one desktop width.

---

## CI/CD Requirements

On every PR to the default branch:

1. Install with frozen lockfile
2. Lint
3. Typecheck
4. Unit/package tests
5. (Optional but recommended) dependency audit

Deploy pipelines for staging may be stubbed, but **must be defined as a requirement** with artifact build for `api` and `mobile` documented. No hand-editing production.

---

## Coding Standards

- Strict static typing for all application, service, and shared package code.
- No unexplained loosely typed escape hatches in critical paths.
- Small PRs; one purpose.
- Prefer explicit error results over thrown mystery errors at boundaries.
- Comments explain why, not what.
- Delete dead code; no committed commented-out blocks.
- Complexity justified in review.

---

## Naming Conventions

| Kind | Convention |
|------|------------|
| Files (TS/JS) | kebab-case |
| UI components | PascalCase |
| Functions / vars | camelCase |
| Constants | SCREAMING_SNAKE or const object |
| Packages | `@commucircle/<name>` for libraries; `mobile` / `api` for apps/services |
| Routes | kebab or explicit map constants |
| Env vars | SCREAMING_SNAKE |
| Events | `domain.action` |
| CSS tokens | `--color-*`, `--space-*`, etc. |

Names reveal intent — no `data`, `temp`, `helper2`.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new engineer completes foundation quickstart to running client shell + API health in **≤ 30 minutes** on a prepared machine (prereqs preinstalled).
- **SC-002**: **100%** of foundation sample UI screens use tokens/primitives with **zero** raw brand hex in sample/feature shell files.
- **SC-003**: **100%** of PRs to default branch run lint + typecheck + foundation tests in CI before merge.
- **SC-004**: API client error normalization correctly surfaces `code`, user-safe `message`, and `request_id` in **100%** of contract fixture cases defined for foundation.
- **SC-005**: Shell meets WCAG 2.2 AA on audited foundation screens with **0 critical** defects.
- **SC-006**: Mobile 375px and desktop 1280px audits show **no** broken overflow/stretch for shell routes.
- **SC-007**: Missing production secret causes API boot failure in staging/production config tests (**fail closed**).

---

## Definition of Done *(Epic 00)*

Epic 00 is done only when ALL are true:

1. Folder architecture exists and matches this spec’s ownership rules.
2. App shell routes (home/sample + not-found) work mobile-first and adapt responsively.
3. Theme + tokens + fonts wired; primitives listed in FR-013 exist and are used by the sample screen.
4. API service health endpoint live; API client consumes it through shared layer.
5. Error, loading, and empty strategies implemented as reusable primitives/patterns.
6. Config/env split documented and enforced for secrets.
7. Structured request-id logging present on API request path.
8. CI runs lint, typecheck, tests on PRs.
9. Coding/naming standards enforced by tooling baselines in `packages/config`.
10. Foundation quickstart documented and executed once successfully.
11. Constitution alignment section satisfied; no auth/ride scope leakage.
12. Checklist validation for this spec remains passing.

---

## Key Entities

- **Workspace Package**: Named unit in the monorepo with clear ownership.
- **Design Token**: Named semantic visual value.
- **Theme**: Bound set of tokens applied at runtime.
- **Route**: Named navigation target in the client shell.
- **ApiError**: Normalized error with code, message, request_id.
- **Environment Config**: Typed public/runtime configuration per environment.
- **Health Status**: API liveness/readiness signal.
- **CI Pipeline**: Quality gate definition for PRs/merges.

---

## Constitution Alignment *(mandatory)*

- **Trust impact**: Reliable platform and calm UX patterns protect user trust before features ship; fail-closed secrets and clear errors reduce chaos.
- **Identity guard**: Foundation introduces no marketplace, gig, feed, or dating mechanics.
- **Mobile-first UX**: Breakpoints, thumb zone, and shell layouts are mobile-first with desktop adaptation only.
- **Privacy**: Logging/monitoring strategies forbid secrets/PII sprawl; analytics remain stubbed and scrubbed.
- **Safety**: Not a peer-interaction epic; still requires supportable request correlation and safe failure modes.
- **Never-become check**: Compliant with `sp/constitution/13-non-negotiable-rules.md` — Design System only, no AI-generic defaults, no dark patterns in shell.

---

## Dependencies & Follow-ons

- **Depends on**: CommuCircle Constitution v1.0.0.
- **Enables**: Epic 01 Authentication & Onboarding and all future product epics.
- **Reconcile**: Align any premature structure from `001-auth-onboarding` to this blueprint when implementing Epic 00.
