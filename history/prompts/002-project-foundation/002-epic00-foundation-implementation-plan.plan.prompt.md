---
id: "002"
title: "Epic00 foundation implementation plan"
stage: plan
date: 2026-08-03
surface: agent
model: Auto
feature: 002-project-foundation
branch: 002-project-foundation
user: unknown
command: /sp.plan
labels: [plan, foundation, nextjs, tailwind, monorepo, epic-00]
links:
  spec: specs/002-project-foundation/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - specs/002-project-foundation/plan.md
  - specs/002-project-foundation/research.md
  - specs/002-project-foundation/data-model.md
  - specs/002-project-foundation/quickstart.md
  - specs/002-project-foundation/contracts/openapi.yaml
tests:
  - none
---

## Prompt

/sp.plan Using the approved Project Foundation specification,

create the complete engineering implementation plan.

Think like a Principal Software Architect.

Break the work into logical implementation phases.

Include:

- Technology stack
- Project initialization
- Next.js architecture
- App Router structure
- Shared libraries
- Theme provider
- Design tokens
- Tailwind configuration
- TypeScript configuration
- ESLint
- Prettier
- Husky
- Commitlint
- Environment variables
- API client
- Error boundaries
- Monitoring
- Logging
- Testing
- Docker
- CI/CD
- Deployment preparation

Do not generate code.

Only produce the engineering implementation roadmap.

## Response snapshot

Produced Epic 00 engineering roadmap (no code): Next.js App Router in `apps/web` (mobile-first; supersedes Expo-primary for foundation), NestJS API, Tailwind+tokens theme, pnpm+Turbo, Husky/Commitlint, phases A–L from init through CI/CD. Artifacts: plan.md, research.md, data-model.md (no product schema), contracts/openapi.yaml (health/ready), quickstart.md. Constitution gates G1–G12 Pass.

## Outcome

- ✅ Impact: Implementation roadmap ready for `/sp.tasks`
- 🧪 Tests: none (plan phase)
- 📁 Files: plan + research + data-model + OpenAPI + quickstart
- 🔁 Next prompts: `/sp.tasks` · optional `/sp.adr primary-client-nextjs-app-router`
- 🧠 Reflection: Explicitly reconciled apps/mobile stub → apps/web to match Next.js mandate + Constitution mobile-first UX

## Evaluation notes (flywheel)

- Failure modes observed: none
- Graders run and results (PASS/FAIL): Constitution Check Pass
- Prompt variant (if applicable): none
- Next experiment (smallest change to try): Generate atomic tasks for phases A–L
