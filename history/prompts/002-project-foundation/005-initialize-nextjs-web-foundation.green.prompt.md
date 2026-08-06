---
id: "005"
title: "Initialize Nextjs web foundation"
stage: green
date: 2026-08-03
surface: agent
model: Auto
feature: 002-project-foundation
branch: 002-project-foundation
user: unknown
command: initialize CommuCircle project foundation
labels: [foundation, nextjs16, tailwind4, shadcn, architecture]
links:
  spec: specs/002-project-foundation/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - apps/web/
  - README.md
  - scripts/validate-workspace.mjs
tests:
  - pnpm run validate:workspace
  - pnpm --filter web typecheck
  - pnpm --filter web lint
  - pnpm --filter web exec prettier --check src
  - pnpm --filter web build
---

## Prompt

We have completed the Constitution.

Now initialize the CommuCircle project.

Requirements:

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS v4
- ESLint
- Prettier
- shadcn/ui
- Framer Motion
- TanStack Query
- Zustand
- React Hook Form
- Zod
- Lucide Icons

Create a production-ready folder structure.

Configure everything following the Constitution.

Create a scalable architecture.

Setup:

- Theme System
- Design Tokens
- Fonts
- Layout
- Providers
- Utils
- Constants
- Types
- Hooks
- Services
- Components
- Features
- App Structure

Everything should be clean, scalable and production-ready.

After setup, verify the project builds successfully.

Do not implement business features yet.

Only create the project foundation.

## Response snapshot

Scaffolded `apps/web` on Next.js 16.2.12 + Tailwind v4 with Constitution tokens (warm teal/paper), DM Sans / Source Serif 4 / IBM Plex Mono, App Router shell, providers (TanStack Query), Zustand UI store, api client stub, shadcn Button/Input/Label, Framer Motion sample home (no business features). Verified typecheck, lint, prettier, and `next build` success.

## Outcome

- ✅ Impact: Production-ready web foundation ready for feature epics
- 🧪 Tests: typecheck/lint/prettier/build PASS
- 📁 Files: apps/web full architecture + README + validate-workspace → web
- 🔁 Next prompts: continue Epic 00 tasks or Epic 01 auth on this shell
- 🧠 Reflection: Mapped shadcn CSS vars to Constitution palette; avoided dark-mode auto theme

## Evaluation notes (flywheel)

- Failure modes observed: stale .next types after deleting app/page.tsx; fixed by cleaning .next
- Graders run and results (PASS/FAIL): build PASS
- Prompt variant (if applicable): none
- Next experiment (smallest change to try): wire live /v1/health when API scaffold exists
