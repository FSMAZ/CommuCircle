# Research: Epic 00 — Project Foundation

**Branch**: `002-project-foundation`  
**Date**: 2026-08-03  
**Purpose**: Lock technology and architecture decisions for the permanent engineering platform.

---

## Decision 1 — Primary Client: Next.js App Router

**Decision**: Product client is **Next.js (App Router)** in `apps/web`, designed **mobile-first** (responsive + PWA-ready). Package name: `web`.

**Rationale**:
- User/plan mandate for Next.js App Router structure.
- Constitution mobile-first is a UX constraint, not a requirement for React Native on day one.
- One responsive Next.js shell ships faster for foundation, auth onboarding web, and desktop adaptation.
- App Router gives layouts, nested routing, and server/client boundaries suitable for a calm product shell.

**Alternatives considered**:
| Option | Why not now |
|--------|-------------|
| Expo React Native (`apps/mobile`) | Strong for native; earlier auth plan assumed it — deferred as optional later app, not foundation blocker |
| Pages Router | Legacy; App Router is current standard |
| Separate mobile + web day one | Over-engineering for Epic 00 |

**Reconcile with spec stubs / Epic 01**: Spec mentioned package name `mobile`. Foundation plan **amends client package to `web`**. Existing empty `apps/mobile` stub from early workspace work SHOULD be removed or renamed during initialization phase — `web` is canonical. Epic 01 auth plan’s Expo client decision is **superseded** for the primary client; native can return later via ADR.

---

## Decision 2 — API: NestJS Modular Monolith

**Decision**: `services/api` on **NestJS + TypeScript**, REST `/v1`, Constitution error envelope.

**Rationale**: Matches Constitution modular monolith; clear modules for future Identity; health endpoint for foundation.

**Alternatives**: Next.js Route Handlers only (rejected — mixes BFF with long-term domain API); Fastify bare (less structure).

---

## Decision 3 — Styling: Tailwind + Design Tokens

**Decision**: **Tailwind CSS v4** (or v3 if v4 toolchain friction) configured from **CSS variables / tokens** sourced in `packages/ui`. No arbitrary purple/neon utilities as brand defaults.

**Rationale**: Utility speed with token discipline; Constitution colors mapped to CSS variables then Tailwind theme extension.

**Alternatives**: CSS Modules only (slower iteration); styled-components runtime (perf/cost).

**Rule**: Feature code uses semantic classes/tokens — not raw hex in class strings.

---

## Decision 4 — Monorepo Tooling

**Decision**: **pnpm workspaces** + **Turborepo** for task orchestration (`lint`, `typecheck`, `test`, `build`).

**Rationale**: Plan already uses pnpm; Turbo caches CI.

---

## Decision 5 — TypeScript / ESLint / Prettier

**Decision**:
- TypeScript **strict** baselines in `packages/config`
- ESLint flat config shared; Next + Nest profiles
- Prettier shared; format on commit via lint-staged

---

## Decision 6 — Git Hooks: Husky + Commitlint

**Decision**: **Husky** pre-commit (lint-staged) + **commitlint** conventional commits (`feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `ci`, `build`).

**Rationale**: Enforces Constitution git/quality expectations early.

---

## Decision 7 — State & Data Fetching (Client)

**Decision**: **TanStack Query** for server state; React context only for theme; no Redux.

**Rationale**: Spec forbids global mutable store by default.

---

## Decision 8 — API Client

**Decision**: `packages/api-client` — fetch wrapper, base URL from env, error envelope parser, `request_id` propagation. Typed helpers generated or hand-maintained against OpenAPI for foundation (`/health` first).

---

## Decision 9 — Observability

**Decision**:
- **Logging**: `pino` (API) structured JSON; request id middleware
- **Monitoring**: OpenTelemetry hooks stub + `/health` + `/ready`; vendor adapter later (Sentry optional for client errors in staging)

**Rationale**: Spec requires correlation and golden-signal documentation without over-binding vendors.

---

## Decision 10 — Testing

**Decision**:
- **Vitest** for packages and API unit/integration
- **Playwright** smoke for App Router shell (home + 404) mobile viewport project
- **Testing Library** for UI primitives
- Contract fixtures for API error envelope

---

## Decision 11 — Docker & Local Infra

**Decision**:
- `infra/docker-compose.yml`: Postgres 16 + Redis 7 (ready for Epic 01; optional for health-only API)
- Dockerfiles: `services/api`, `apps/web` (multi-stage)
- API can run health without DB in Epic 00; compose still provided for platform completeness

---

## Decision 12 — CI/CD & Deploy Prep

**Decision**:
- GitHub Actions (or compatible): `install → lint → typecheck → test → build`
- Deploy prep: container images + env matrix docs for staging/production; actual cloud provider left as adapter (Fly/Render/AWS) documented in deployment section — **default target: container deploy to staging**

---

## Decision 13 — Fonts

**Decision**: Next.js `next/font` for **Source Serif 4**, **DM Sans**, **IBM Plex Mono** (self-hosted via Google font packages or files) — Constitution font strategy.

---

## Resolved Clarifications

| Topic | Resolution |
|-------|------------|
| Expo vs Next | Next.js App Router primary (`apps/web`) |
| Package name mobile vs web | `web` canonical |
| Tailwind vs CSS-in-JS | Tailwind + CSS variables from tokens |
| DB required in Epic 00 | Not for health; Postgres in compose for readiness |
| Microservices | No |

No remaining NEEDS CLARIFICATION for Epic 00 planning.

📋 Architectural decision detected: Primary client Next.js (superseding Expo-first auth plan) — Document? Run `/sp.adr primary-client-nextjs-app-router`.
