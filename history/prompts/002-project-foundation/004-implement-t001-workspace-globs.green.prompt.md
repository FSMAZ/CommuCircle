---
id: "004"
title: "Implement T001 workspace globs"
stage: green
date: 2026-08-03
surface: agent
model: Auto
feature: 002-project-foundation
branch: 002-project-foundation
user: unknown
command: /sp.implement
labels: [implement, t001, pnpm, workspace, green]
links:
  spec: specs/002-project-foundation/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - pnpm-workspace.yaml
  - scripts/validate-workspace.mjs
  - specs/002-project-foundation/tasks.md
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

/sp.implement Implement ONLY the first incomplete engineering task.

Requirements:

- Follow the Project Constitution.
- Follow the approved Specification.
- Follow the approved Engineering Plan.
- Follow the approved Tasks.

Write production-ready code.

Never create shortcuts.

Never generate placeholder implementations.

Never skip validation.

After implementation automatically:

- run lint
- run formatting
- run type checking
- run tests

Fix every issue before finishing.

Stop after completing exactly ONE task.

Do not continue automatically.

Implement ONLY the first incomplete engineering task.

## Response snapshot

Completed T001 only: aligned `pnpm-workspace.yaml` to Epic 00 foundation with globs `apps/*`, `packages/*`, `services/*`; updated validate-workspace messaging. Validated with install, validate:workspace, list -r. Lint/format/typecheck/test exit 0 via --if-present. Marked T001 [x]. Did not start T002.

## Outcome

- ✅ Impact: Workspace globs confirmed as Epic 00 source of truth
- 🧪 Tests: validate:workspace PASS; recursive list shows 6 packages + root
- 📁 Files: pnpm-workspace.yaml, validate-workspace.mjs comments, tasks.md
- 🔁 Next prompts: `/sp.implement` for T002 (turbo.json)
- 🧠 Reflection: Globs were already correct; work was production documentation alignment + validation gate

## Evaluation notes (flywheel)

- Failure modes observed: none
- Graders run and results (PASS/FAIL): checklist PASS; validate:workspace PASS
- Prompt variant (if applicable): none
- Next experiment (smallest change to try): T002 Turbo pipeline only
