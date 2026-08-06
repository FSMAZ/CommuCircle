---
id: "001"
title: "Epic01 auth onboarding spec"
stage: spec
date: 2026-08-03
surface: agent
model: Auto
feature: 001-auth-onboarding
branch: 001-auth-onboarding
user: unknown
command: /sp.specify
labels: [spec, auth, onboarding, epic-01, trust]
links:
  spec: specs/001-auth-onboarding/spec.md
  ticket: null
  adr: null
  pr: null
files:
  - specs/001-auth-onboarding/spec.md
  - specs/001-auth-onboarding/checklists/requirements.md
  - history/prompts/001-auth-onboarding/001-epic01-auth-onboarding-spec.spec.prompt.md
tests:
  - none
---

## Prompt

/sp.specify We are starting development of CommuCircle.

The Project Constitution is the single source of truth and MUST be followed.

Create the COMPLETE Product Specification for Epic 01.

Epic Name

Authentication & Onboarding

Do not think about implementation.

Only define WHAT should be built.

Include:

- Goals
- User Stories
- Functional Requirements
- Non Functional Requirements
- User Flow
- Edge Cases
- Success Criteria
- Validation Rules
- Acceptance Criteria
- Security Requirements
- Accessibility Requirements
- Mobile First Behaviour
- Empty States
- Loading States
- Error States

Authentication must include

- Sign Up
- Login
- Logout
- Forgot Password
- Email Verification
- Phone Verification
- Session Management
- Trusted Device
- Remember Me
- JWT Strategy
- Refresh Token Behaviour
- Password Rules
- OTP Rules

The experience should feel extremely simple.

Reduce cognitive load.

Never overwhelm users.

Do not implement.

Only produce a complete specification.

Challenge every assumption before writing.

Think like a Senior Product Manager.

## Response snapshot

Created branch `001-auth-onboarding` and complete product spec for Epic 01 Authentication & Onboarding. Progressive trust path: signup → limited session → email verify → phone verify → consents → ready handoff. Defined password/OTP rules, Remember Me vs Trusted Device, JWT access (15m) + rotating refresh (24h / 30d), replay revocation. Checklist validation passed with no NEEDS CLARIFICATION markers; assumptions A1–A8 documented.

## Outcome

- ✅ Impact: Epic 01 WHAT-spec ready for clarify/plan; constitution-aligned trust gating
- 🧪 Tests: none (spec only)
- 📁 Files: spec.md + requirements checklist + PHR
- 🔁 Next prompts: `/sp.clarify` or `/sp.plan`
- 🧠 Reflection: Bounded onboarding away from routes/matching; JWT specified as behaviour not stack

## Evaluation notes (flywheel)

- Failure modes observed: create-new-feature.ps1 Join-Path multi-arg failed on Windows PowerShell after branch/spec dir creation; completed scaffold manually for prompts dir
- Graders run and results (PASS/FAIL): checklist PASS
- Prompt variant (if applicable): none
- Next experiment (smallest change to try): Fix Join-Path in create-new-feature.ps1 for Windows PowerShell 5.x
