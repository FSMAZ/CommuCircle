<!--
Sync Impact Report
- Version change: (none/template) → 1.0.0
- Modified principles: placeholders → CommuCircle Core Principles I–VIII
- Added sections: Full DNA index (sp/constitution/), Decision Hierarchy,
  Constitution Check Gates, Compliance, Feeling Targets
- Removed sections: template placeholder principles only
- Templates requiring updates:
  - .specify/templates/plan-template.md ✅ updated
  - .specify/templates/spec-template.md ✅ updated
  - .specify/templates/tasks-template.md ✅ updated
  - .cursor/commands/*.md ✅ reviewed (generic; no CLAUDE-only refs requiring change)
  - .cursor/rules/guidelines.md ✅ updated (constitution path note)
- Follow-up TODOs: none deferred; stack-specific ADRs expected at /sp.plan time
-->

# CommuCircle Constitution

**Version**: 1.0.0 | **Ratified**: 2026-08-03 | **Last Amended**: 2026-08-03

This file is the governance index and gate list for Spec-Driven Development.  
The full product DNA lives in **`sp/constitution/`** and is binding.

CommuCircle is a **Trusted Daily Commute Platform**: a human-first community where trusted people sharing the same daily route safely discover each other and commute together.

- Trust is the product.
- Community is the product.
- The ride is the outcome.

CommuCircle is NOT Uber, NOT Careem, NOT BlaBlaCar.

---

## Full DNA (Authoritative Files)

| File | Topic |
|------|-------|
| [`sp/constitution/00-overview.md`](../../sp/constitution/00-overview.md) | Overview & reading order |
| [`sp/constitution/01-product-philosophy.md`](../../sp/constitution/01-product-philosophy.md) | Philosophy & human-first |
| [`sp/constitution/02-brand-identity.md`](../../sp/constitution/02-brand-identity.md) | Brand, color, type |
| [`sp/constitution/03-design-system.md`](../../sp/constitution/03-design-system.md) | Tokens & components |
| [`sp/constitution/04-ux-rules.md`](../../sp/constitution/04-ux-rules.md) | Layout, responsive, motion, touch |
| [`sp/constitution/05-engineering.md`](../../sp/constitution/05-engineering.md) | Quality, structure, git, tests |
| [`sp/constitution/06-frontend.md`](../../sp/constitution/06-frontend.md) | Frontend standards |
| [`sp/constitution/07-backend.md`](../../sp/constitution/07-backend.md) | Backend & API |
| [`sp/constitution/08-database.md`](../../sp/constitution/08-database.md) | Database standards |
| [`sp/constitution/09-security.md`](../../sp/constitution/09-security.md) | Auth, privacy, sessions |
| [`sp/constitution/10-performance.md`](../../sp/constitution/10-performance.md) | Performance |
| [`sp/constitution/11-accessibility.md`](../../sp/constitution/11-accessibility.md) | Accessibility |
| [`sp/constitution/12-infrastructure.md`](../../sp/constitution/12-infrastructure.md) | Deploy, ops, analytics |
| [`sp/constitution/13-non-negotiable-rules.md`](../../sp/constitution/13-non-negotiable-rules.md) | Hard DO/DON'T & never-become |

---

## Core Principles

### I. Trust Before Convenience

If a shortcut reduces friction but reduces trust clarity, reject it.  
Every feature MUST increase verifiable trust or protect it.

### II. Same Route, Same Circle

Value concentrates on recurring daily routes and familiar faces — not infinite stranger discovery or marketplace matching.

### III. Calm Clarity

Every screen has one primary job. Interfaces MUST reduce cognitive load. Copy MUST be warm, adult, and specific.

### IV. Mobile Thumb Reality

Mobile-first is mandatory. Desktop is an adaptation. Primary actions MUST sit in the thumb zone; targets ≥ 48×48px.

### V. Instant Feeling

Fast is a feature. Touch feedback ≤ 100ms. Habitual commute paths MUST feel instant; performance regressions are bugs.

### VI. Privacy Is Respect

Collect only what trust and safety require. Explain asks. Never sell location history. Analytics MUST scrub PII.

### VII. Craft Over Novelty

Timeless warm visuals. Design System only. No purple/neon/cyberpunk identity. No AI-generic or Bootstrap aesthetics. Motion explains — never decorates.

### VIII. Peer Equality & Safety

Members are peers, not drivers-as-inventory and riders-as-customers. Safety tools MUST remain reachable. AuthZ defaults to deny and is enforced server-side.

---

## Decision Hierarchy

When trade-offs conflict, resolve in order:

1. Safety & Trust  
2. Human Clarity  
3. Mobile-First Usability  
4. Performance  
5. Maintainability  
6. Expansion (only if 1–5 intact)

---

## Feeling Targets

MUST feel: human, premium, elegant, minimal, fast, safe, calm, welcoming, trustworthy, crafted.

MUST NEVER feel: AI-generated, template-based, Bootstrap, generic SaaS, corporate, cluttered, overdesigned, overanimated, colorful without purpose.

---

## Constitution Check Gates

*Used by `/sp.plan` — MUST pass before Phase 0 research completes; re-check after Phase 1 design.*

| Gate | Pass criteria |
|------|----------------|
| G1 Trust | Feature increases or protects trust; no dark patterns |
| G2 Identity | Does not push toward ride-hailing marketplace, gig platform, social feed, or dating mechanics |
| G3 Mobile-first | Designed for thumb; desktop is adaptation only |
| G4 Design System | Uses tokens/components; no one-off UI chrome |
| G5 Visual | No purple/neon/cyberpunk/random gradient identity |
| G6 Motion | Animations explain state; honor reduced motion |
| G7 Privacy | Data minimization + explainable sensitive asks |
| G8 Security | Server AuthZ, session rules, fail closed |
| G9 Performance | Habitual path budgets respected |
| G10 A11y | WCAG 2.2 AA for touched user flows |
| G11 Data | Schema docs cover relationships, constraints, indexes, migrations, backups, scale notes when DB changes |
| G12 Never-become | Explicit check against `13-non-negotiable-rules.md` |

Violations require Complexity Tracking justification **and** must not breach identity guards (G2/G12). Identity guards are non-waivable without Constitution amendment.

---

## Governance

1. This Constitution supersedes conflicting practices in specs, plans, tasks, and code reviews.
2. Amendments require: written proposal, impact note, Sync Impact Report update, semantic version bump, and `LAST_AMENDED_DATE` update.
3. Versioning: **MAJOR** remove/redefine principles or identity guards; **MINOR** add/expand sections; **PATCH** clarifications only.
4. All PRs affecting UX, trust, privacy, or platform behavior MUST verify compliance with Core Principles and `sp/constitution/13-non-negotiable-rules.md`.
5. Runtime guidance for agents: `.cursor/rules/guidelines.md`; product DNA: `sp/constitution/`.
6. Significant architecture choices still use ADRs via `/sp.adr` after human consent — ADRs may not override this Constitution.

**Compliance review**: At each `/sp.specify`, `/sp.plan`, and `/sp.tasks` run, agents MUST load this file and the relevant `sp/constitution/*` chapters before drafting.
