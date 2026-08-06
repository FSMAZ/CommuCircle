# Implementation Plan: Epic 00 — Project Foundation

**Branch**: `002-project-foundation` | **Date**: 2026-08-03 | **Spec**: [spec.md](./spec.md)  
**Input**: Approved Project Foundation specification + engineering roadmap request (Next.js App Router, Tailwind, tooling, CI/CD).  
**Research**: [research.md](./research.md) · **Data**: [data-model.md](./data-model.md) · **Contracts**: [contracts/](./contracts/) · **Quickstart**: [quickstart.md](./quickstart.md)

**Note**: Engineering roadmap only — no application source generated in this phase.

---

## Summary

Stand up CommuCircle’s permanent platform: pnpm+Turbo monorepo, **Next.js App Router** mobile-first client (`apps/web`), NestJS API shell (`services/api`), Design System tokens + Tailwind + theme provider (`packages/ui`), shared domain/api-client/config, Husky/Commitlint quality gates, Docker, observability stubs, tests, and CI/CD deploy preparation — so every later epic builds on one blueprint.

---

## Technical Context

**Language/Version**: TypeScript 5.x · Node.js 22 LTS  
**Primary Dependencies**: Next.js (App Router) · React · Tailwind CSS · NestJS · pnpm · Turborepo · Vitest · Playwright · Testing Library · Husky · Commitlint · lint-staged · Prettier · ESLint · Pino · TanStack Query · Zod (domain)  
**Storage**: None required for Epic 00 runtime health; Postgres 16 + Redis 7 provided via Docker Compose for platform readiness  
**Testing**: Vitest · Testing Library · Playwright (mobile viewport) · OpenAPI fixture checks  
**Target Platform**: Mobile-first responsive web (PWA-ready); desktop adaptation  
**Project Type**: Monorepo — web app + API + shared packages  
**Performance Goals**: ≤100ms press feedback on shell controls; no multi-second blank shell; health endpoint fast locally  
**Constraints**: Constitution mobile-first UX; Design System only; no auth/rides; no purple/neon identity; secrets never in git  
**Scale/Scope**: Platform for millions later; Epic 00 ships shells + gates, not product features  

---

## Constitution Check

*Source: `.specify/memory/constitution.md` + `sp/constitution/` v1.0.0*

| Gate | Status | Notes |
|------|--------|-------|
| G1 Trust | **Pass** | Calm shell, fail-closed secrets, supportable request ids |
| G2 Identity | **Pass** | No marketplace/gig/feed/dating |
| G3 Mobile-first | **Pass** | Next.js UX mobile-first breakpoints/thumb patterns; desktop adaptation |
| G4 Design System | **Pass** | `packages/ui` tokens + primitives; Tailwind mapped to tokens |
| G5 Visual | **Pass** | Constitution warm teal palette via tokens |
| G6 Motion | **Pass** | Minimal shell motion; reduced-motion honored |
| G7 Privacy | **Pass** | Structured logs scrub secrets; no PII analytics in foundation |
| G8 Security | **Pass** | Env secrets, TLS-in-non-local, dependency audit in CI |
| G9 Performance | **Pass** | Shell budgets + next/font + lean sample route |
| G10 A11y | **Pass** | AA on primitives/shell; focus/labels |
| G11 Data | **Pass** | No product schema; health-only — see data-model |
| G12 Never-become | **Pass** | Checked against non-negotiables |

**Post-design re-check**: All gates **Pass**. Client package rename `mobile`→`web` is a foundation amendment noted in research (not a gate failure).

---

## Technology Stack

| Layer | Choice |
|-------|--------|
| Monorepo | pnpm 9 + Turborepo |
| Client | Next.js App Router (`apps/web`) |
| Styling | Tailwind + CSS variables from `packages/ui` tokens |
| Fonts | `next/font` — Source Serif 4, DM Sans, IBM Plex Mono |
| API | NestJS modular monolith (`services/api`) |
| Validation schemas | Zod in `packages/domain` |
| HTTP client | `packages/api-client` |
| Server state (client) | TanStack Query |
| Logging | Pino (API) |
| Unit/integration | Vitest |
| E2E smoke | Playwright |
| Git hooks | Husky + lint-staged + Commitlint |
| Containers | Docker multi-stage for `web` + `api`; Compose for Postgres/Redis |
| CI | GitHub Actions (install → lint → typecheck → test → build) |

---

## Implementation Phases (Roadmap)

### Phase A — Project Initialization

**Intent**: Canonical workspace, remove conflicting stubs, shared tooling entrypoints.

- Finalize `pnpm-workspace.yaml` / root scripts / Turbo pipeline  
- Add/replace client path: **`apps/web`** (retire or rename `apps/mobile` stub)  
- Scaffold empty `packages/{ui,domain,api-client,config}` package.json + tsconfigs extending base  
- Scaffold `services/api` Nest shell  
- Root `README` + foundation quickstart link  
- `.gitignore` / `.dockerignore` / `.env.example` files (no secrets)

**Exit**: `pnpm install` + `turbo run build` no-op/success on stubs.

---

### Phase B — TypeScript, ESLint, Prettier

**Intent**: One standard for all packages.

- `packages/config/tsconfig.base.json` (strict)  
- ESLint flat config exports: `base`, `next`, `nest`  
- Prettier config + ignore  
- Package scripts: `lint`, `format`, `typecheck`  
- Turbo tasks wire these

**Exit**: Lint/typecheck run clean on empty scaffolds.

---

### Phase C — Husky, Commitlint, lint-staged

**Intent**: Local quality gates before CI.

- Husky `pre-commit` → lint-staged (ESLint/Prettier on staged)  
- Husky `commit-msg` → commitlint conventional commits  
- Document commit types in README

**Exit**: Bad commit message rejected; staged format/lint runs.

---

### Phase D — Design Tokens, Tailwind, Theme Provider

**Intent**: Constitution visual system as code.

- Token modules in `packages/ui` (primitive → semantic → component)  
- CSS variables stylesheet generated/maintained from tokens  
- Tailwind config maps to CSS variables (colors, spacing, radii, fonts, breakpoints)  
- `ThemeProvider` (React context) wrapping CSS variable root; light-warm only  
- Font strategy wired in Next via `next/font` + token font families  
- Primitives contracts: Screen, Text, Button, TextField, Stack, Banner, EmptyState, InlineSpinner, SkeletonBox  

**Exit**: Sample usage compiles; no raw brand hex in sample route files.

---

### Phase E — Next.js Architecture & App Router Structure

**Intent**: Mobile-first product shell.

```text
apps/web/
  app/
    layout.tsx              # root: fonts, ThemeProvider, QueryProvider
    (shell)/
      layout.tsx            # screen chrome, padding, max-width
      page.tsx              # foundation home/sample
    not-found.tsx           # EmptyState pattern
    global-error.tsx        # error boundary fallback
    api/                    # optional BFF stubs — prefer services/api for domain
  src/
    features/_foundation/   # sample-only compositions
    lib/env.ts              # public env parsing
```

- Mobile-first layouts; sticky primary action region patterns  
- Breakpoints per spec (`bp-sm`…`bp-xl`)  
- Reserved route slots documented for future auth (no auth implementation)  
- Error boundaries: route + global  
- Loading UI: `loading.tsx` skeleton for shell segment  

**Exit**: Home + 404 work at 375px and 1280px.

---

### Phase F — Shared Libraries

| Package | Responsibility |
|---------|----------------|
| `@commucircle/config` | TS/ESLint/Prettier baselines |
| `@commucircle/ui` | Tokens, theme, primitives |
| `@commucircle/domain` | Shared Zod helpers, error code constants |
| `@commucircle/api-client` | HTTP + envelope parse + health helper |

Boundary rules from spec enforced (ui ↛ api-client; domain pure).

---

### Phase G — Environment Variables

| Variable | Surface | Purpose |
|----------|---------|---------|
| `NEXT_PUBLIC_APP_ENV` | web | local/staging/production |
| `NEXT_PUBLIC_API_BASE_URL` | web | API origin |
| `API_PORT` | api | listen port |
| `LOG_LEVEL` | api | pino level |
| `DATABASE_URL` | api | reserved; optional Epic 00 |
| `REDIS_URL` | api | reserved; optional Epic 00 |
| `CORS_ORIGINS` | api | explicit allowlist |

- Typed parsers; production/staging **fail closed** on missing required secrets when those secrets become required  
- `.env.example` only in git  

---

### Phase H — API Client, Error Handling, Boundaries

- `createClient({ baseUrl, getAccessToken? })`  
- Parse Constitution error envelope  
- Propagate/display `request_id`  
- TanStack Query default options (retries on GET only)  
- Next `error.tsx` / `global-error.tsx` map to calm Banner/EmptyState  
- Never render stack traces to users  

---

### Phase I — Logging & Monitoring

**API**

- Pino structured logs  
- Request ID middleware (`X-Request-Id`)  
- `GET /v1/health` liveness  
- `GET /v1/ready` readiness (deps optional in Epic 00 → ready if process up)

**Client**

- Minimal error reporting hook interface (no-op local; staging adapter slot)  
- No PII in console diagnostics  

**Docs**: Golden signals ownership table in quickstart/ops note.

---

### Phase J — Testing

- Vitest: tokens spot-check, api-client envelope parse, domain exports  
- Testing Library: Button/TextField a11y name/label  
- Playwright: home + 404 @ 375px  
- Turbo `test` in CI  

---

### Phase K — Docker

- `infra/docker-compose.yml`: Postgres 16, Redis 7, optional api/web services  
- `services/api/Dockerfile` multi-stage  
- `apps/web/Dockerfile` multi-stage (standalone Next output)  
- Compose profiles: `infra` vs `full`  

---

### Phase L — CI/CD & Deployment Preparation

**CI (PR)**

1. Checkout + pnpm freeze install  
2. lint  
3. typecheck  
4. test  
5. build (`web`, `api`, packages)  
6. `npm/pnpm audit` (fail on critical when baseline set)  

**CD prep (not necessarily live prod cutover)**

- Build & publish container images (staging registry placeholder)  
- Document staging/production env matrix  
- Document rollback (previous image)  
- No hand-edit production  

---

## Next.js Architecture (Detail)

- **Server Components by default**; client components only for theme toggle stubs, query hooks, interactive primitives.  
- **Route groups** for shell vs future marketing if needed.  
- **No pages router**.  
- **Metadata API** for calm default titles.  
- **Mobile-first CSS** via Tailwind; desktop max-width containers.  
- Future auth: middleware slot documented, unimplemented.

---

## App Router Structure (Canonical)

```text
app/
  layout.tsx
  global-error.tsx
  not-found.tsx
  (shell)/
    layout.tsx
    page.tsx
    loading.tsx
    error.tsx
```

---

## Theme Provider & Design Tokens

- Tokens authored in `packages/ui/src/tokens/*`  
- Emitted as CSS variables on `:root`  
- `ThemeProvider` ensures document Element has data-theme=`light`  
- Tailwind `theme.extend` reads `var(--color-brand)` etc.  
- Forbidden utilities as brand defaults: purple/neon palettes  

---

## Tailwind Configuration

- Content globs: `apps/web/**/*`, `packages/ui/**/*`  
- Breakpoint keys aligned to spec  
- Spacing scale from `--space-*`  
- Plugins: none required for Epic 00 (avoid bloat)  

---

## Project Structure (Source)

```text
apps/web/                     # Next.js App Router (mobile-first)
services/api/                 # NestJS API
packages/ui/
packages/domain/
packages/api-client/
packages/config/
infra/docker-compose.yml
infra/ci/                     # or .github/workflows/
scripts/
sp/constitution/
specs/
```

**Structure Decision**: Web + API monorepo. Spec’s `apps/mobile` name is amended to `apps/web` per research Decision 1.

---

## Database Impact

Epic 00 ships **no product schema**. Compose provisions Postgres/Redis for later epics. See [data-model.md](./data-model.md).

---

## API Design (Foundation)

See [contracts/openapi.yaml](./contracts/openapi.yaml):

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/v1/health` | Liveness |
| GET | `/v1/ready` | Readiness |

Error envelope standard for all future endpoints.

---

## Security Strategy (Foundation)

- Secrets only via env  
- CORS allowlist in non-local  
- Helmet-equivalent headers on API  
- Dependency audit in CI  
- TLS required staging/production terminations  

---

## Performance Strategy

- `next/font` subsetting  
- Avoid heavy client bundles on home  
- API health allocation-free path  
- Lighthouse/Playwright budgets documented qualitatively for shell  

---

## Accessibility Strategy

- Primitive a11y in UI package  
- Landmark regions in shell layout  
- Focus visible; skip-link optional in shell  
- Reduced motion media query  

---

## Risks

| Risk | Mitigation |
|------|------------|
| Expo vs Next confusion with Epic 01 docs | Research Decision 1 + ADR suggestion; reconcile auth plan |
| Tailwind arbitrary values bypass tokens | Lint rule / review checklist |
| Monorepo CI time | Turbo cache |
| Premature auth in shell | Explicit non-goals in PR template |

---

## Dependencies

- Constitution v1.0.0  
- Foundation spec  
- Node 22 + pnpm 9  
- Docker (local infra)  

**Enables**: Epic 01 auth (must use `web` + shared packages + error envelope).

---

## Migration / Reconciliation Strategy

1. Treat this plan as structural source of truth.  
2. Rename/remove `apps/mobile` stub → `apps/web`.  
3. Update Epic 01 plan client references from Expo → Next.js in a follow-up amend (or ADR).  
4. Keep workspace package names for ui/domain/api-client/config.  
5. No user data migration (greenfield).  

---

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

---

## Plan Exit Criteria

- [x] research.md decisions locked (Next.js primary)  
- [x] plan.md phases + stack complete  
- [x] data-model.md (platform-only)  
- [x] contracts/ health OpenAPI  
- [x] quickstart.md  
- [x] tasks.md via `/sp.tasks` (71 atomic tasks)  
- [ ] ADR optional for Next.js client  

---

## Suggested Task Generation Order (`/sp.tasks`)

1. Phase A init  
2. Phase B–C tooling hooks  
3. Phase D tokens/Tailwind/theme/primitives  
4. Phase E App Router shell  
5. Phase H–I api-client + API health/logging  
6. Phase J tests  
7. Phase K–L Docker + CI/CD  
