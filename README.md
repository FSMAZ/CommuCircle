# CommuCircle

Trusted Daily Commute Platform — human-first community for people who share a daily route.

**Trust is the product. Community is the product. The ride is the outcome.**

## Constitution & specs

- Product DNA: [`sp/constitution/`](./sp/constitution/)
- Epic 00 foundation: [`specs/002-project-foundation/`](./specs/002-project-foundation/)
- Quickstart: [`specs/002-project-foundation/quickstart.md`](./specs/002-project-foundation/quickstart.md)

## Stack (apps/web)

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS v4
- ESLint + Prettier
- shadcn/ui primitives
- Framer Motion · TanStack Query · Zustand
- React Hook Form · Zod · Lucide

## Monorepo

| Path | Package | Role |
|------|---------|------|
| `apps/web` | `web` | Mobile-first product client |
| `services/api` | `api` | NestJS API (scaffold) |
| `packages/ui` | `@commucircle/ui` | Shared design system (later) |
| `packages/domain` | `@commucircle/domain` | Shared domain |
| `packages/api-client` | `@commucircle/api-client` | Shared API client |
| `packages/config` | `@commucircle/config` | Shared tooling config |

## Commands

```bash
pnpm install
pnpm run validate:workspace
pnpm --filter web dev
pnpm --filter web build
pnpm --filter web lint
pnpm --filter web typecheck
```

Copy `apps/web/.env.example` → `apps/web/.env.local` for local public env.

## Architecture (web)

```text
apps/web/src/
  app/                 # App Router (shell, errors, not-found)
  components/ui        # shadcn primitives
  components/layout    # shell chrome
  components/shared    # cross-feature UI
  features/            # vertical features (no business features yet)
  providers/           # Query + app providers
  stores/              # Zustand UI state
  services/            # API access layer
  hooks/
  lib/                 # utils, env, form schemas
  constants/
  types/
  config/
```
