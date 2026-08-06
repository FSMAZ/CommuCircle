---
id: "003"
title: "Epic00 atomic foundation tasks"
stage: tasks
date: 2026-08-03
surface: agent
model: Auto
feature: 002-project-foundation
branch: 002-project-foundation
user: unknown
command: /sp.tasks
labels: [tasks, epic-00, foundation, nextjs, atomic]
links:
  spec: specs/002-project-foundation/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - specs/002-project-foundation/tasks.md
  - specs/002-project-foundation/plan.md
tests:
  - none
---

## Prompt

/sp.tasks Using the approved engineering plan,

break the Project Foundation into atomic implementation tasks.

Every task must:

- be independently executable
- be reviewable
- have a Definition of Done
- include validation requirements
- include testing requirements

Keep tasks very small.

Each task should take between 15 and 60 minutes.

Do not generate code.

Using the approved engineering plan,

## Response snapshot

Created 71 atomic tasks (T001–T071) in tasks.md: Setup 8, Foundational 12, US1–US6 mapped to plan phases A–L, Polish 7. Each task has SpecKit checklist line, Est 15–60m, Deps, DoD, Validation, Testing. MVP = T001–T030. Client path locked to apps/web.

## Outcome

- ✅ Impact: Executable foundation backlog ready for `/sp.implement`
- 🧪 Tests: per-task testing requirements defined
- 📁 Files: tasks.md; plan exit criterion updated
- 🔁 Next prompts: `/sp.analyze` or `/sp.implement` starting T001
- 🧠 Reflection: Kept Nest health + Next shell split so US1 demos without waiting for full design system

## Evaluation notes (flywheel)

- Failure modes observed: none
- Graders run and results (PASS/FAIL): format checklist + EM cards
- Prompt variant (if applicable): none
- Next experiment (smallest change to try): Implement T001 only
