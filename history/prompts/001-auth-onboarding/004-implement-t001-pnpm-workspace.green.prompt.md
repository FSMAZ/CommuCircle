---
id: "004"
title: "Implement T001 pnpm workspace"
stage: green
date: 2026-08-03
surface: agent
model: Auto
feature: 001-auth-onboarding
branch: 001-auth-onboarding
user: unknown
command: /sp.implement
labels: [implement, t001, pnpm, monorepo, green]
links:
  spec: specs/001-auth-onboarding/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - pnpm-workspace.yaml
  - package.json
  - .npmrc
  - .gitignore
  - .dockerignore
  - README.md
  - scripts/validate-workspace.mjs
  - apps/mobile/package.json
  - services/api/package.json
  - packages/ui/package.json
  - packages/domain/package.json
  - packages/api-client/package.json
  - packages/config/package.json
  - specs/001-auth-onboarding/tasks.md
tests:
  - pnpm install
  - pnpm run validate:workspace
  - pnpm list -r --depth -1
  - pnpm run lint
  - pnpm run format
  - pnpm run typecheck
  - pnpm run test
---

## Prompt

/sp.implement Implement ONLY the first incomplete task.

Follow the Constitution.

Follow the Engineering Plan.

Follow the Design Rules.

Do not modify unrelated files.

Do not create shortcuts.

Write production-ready code.

Maintain clean architecture.

Document decisions.

After implementation

Run validation

Run lint

Run formatting

Run type checking

Run tests

Fix issues automatically before finishing.

Never continue to the next task.

Stop after completing exactly one task.

## Response snapshot

Completed T001 only: pnpm workspace root (`pnpm-workspace.yaml`, root `package.json`, `.npmrc`), stub packages for mobile/api/ui/domain/api-client/config, README → quickstart, `.gitignore`/`.dockerignore`, `scripts/validate-workspace.mjs`. Validated with install + validate:workspace + list -r. Lint/format/typecheck/test scripts no-op via `--if-present` until T002+. Marked T001 [x]. Stopped without starting T002.

## Outcome

- ✅ Impact: Monorepo workspace resolves 7 projects; T001 done
- 🧪 Tests: validate:workspace OK; install OK; recursive lint/format/typecheck/test exit 0 (no package scripts yet)
- 📁 Files: workspace root + 6 stub package.json + ignore/README/validator
- 🔁 Next prompts: `/sp.implement` for T002 (shared TS/ESLint config)
- 🧠 Reflection: Kept stubs free of Nest/Expo runtime to avoid stealing T004/T005 scope

## Evaluation notes (flywheel)

- Failure modes observed: corepack enable EPERM on Program Files; used npm i -g pnpm@9.15.9
- Graders run and results (PASS/FAIL): validate:workspace PASS; checklist requirements PASS before implement
- Prompt variant (if applicable): none
- Next experiment (smallest change to try): Implement T002 only
