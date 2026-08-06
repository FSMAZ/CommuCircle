# 00 — Overview

**Product**: CommuCircle  
**Category**: Trusted Daily Commute Platform  
**Constitution Version**: 1.0.0  
**Ratified**: 2026-08-03  
**Last Amended**: 2026-08-03  
**Canonical Index**: `.specify/memory/constitution.md`  
**Full DNA**: `sp/constitution/`

---

## What This Is

This Constitution is the permanent operating system of CommuCircle.

It is not a PRD.  
It is not an MVP checklist.  
It is not a tech stack memo.

Every Specification, Plan, Task, Design, and Implementation MUST comply with these files. When any other document conflicts with this Constitution, the Constitution wins.

---

## Product One-Liner

CommuCircle is a human-first community platform where trusted people who share the same daily route safely discover each other and commute together.

- **Trust is the product.**
- **Community is the product.**
- **The ride is the outcome.**

---

## What CommuCircle Is Not

| Not this | Why |
|----------|-----|
| Uber / Careem | Not a marketplace for strangers to hail rides |
| BlaBlaCar | Not long-distance trip listing |
| Generic social network | Not endless feeds or vanity metrics |
| Gig platform | Drivers are not workers; members are peers |

Full list: [`13-non-negotiable-rules.md`](./13-non-negotiable-rules.md).

---

## How to Use This Constitution

1. Read `00-overview.md` (this file) and `13-non-negotiable-rules.md` before any feature work.
2. For product/UX decisions → `01`, `02`, `04`.
3. For visual/UI work → `02`, `03`, `04`, `11`.
4. For engineering → `05` through `12`.
5. Every `/sp.specify`, `/sp.plan`, `/sp.tasks`, and implementation MUST run a Constitution Check against the gates in `.specify/memory/constitution.md`.

---

## File Map

| File | Owns |
|------|------|
| [`01-product-philosophy.md`](./01-product-philosophy.md) | Philosophy, human-first experience, core principles |
| [`02-brand-identity.md`](./02-brand-identity.md) | Brand, product personality, psychology, visual identity, color, type |
| [`03-design-system.md`](./03-design-system.md) | Tokens, components, buttons, inputs, forms, sheets, icons, states |
| [`04-ux-rules.md`](./04-ux-rules.md) | Spacing, grid, layout, responsive, motion, touch, gestures |
| [`05-engineering.md`](./05-engineering.md) | Quality, structure, naming, git, docs, testing, maintainability |
| [`06-frontend.md`](./06-frontend.md) | Frontend architecture and UI engineering |
| [`07-backend.md`](./07-backend.md) | Backend and API standards |
| [`08-database.md`](./08-database.md) | Schema, indexes, migrations, scale |
| [`09-security.md`](./09-security.md) | AuthN, AuthZ, privacy, sessions, security |
| [`10-performance.md`](./10-performance.md) | Speed, perceived performance |
| [`11-accessibility.md`](./11-accessibility.md) | Inclusive design and a11y compliance |
| [`12-infrastructure.md`](./12-infrastructure.md) | Deploy, ops, logging, monitoring, analytics, scale |
| [`13-non-negotiable-rules.md`](./13-non-negotiable-rules.md) | Hard DO/DON'T and identity guards |

---

## Decision Hierarchy

When choices conflict, resolve in this order:

1. **Safety & Trust** — never trade for growth hacks
2. **Human Clarity** — never trade for novelty
3. **Mobile-First Usability** — never trade for desktop polish
4. **Performance** — never trade for decorative complexity
5. **Maintainability** — never trade for cleverness
6. **Expansion** — only after 1–5 are intact

---

## Feeling Targets

The product MUST feel: human, premium, elegant, minimal, fast, safe, calm, welcoming, trustworthy, emotionally comfortable, crafted.

The product MUST NEVER feel: AI-generated, template-based, Bootstrap-like, generic SaaS, corporate, cluttered, overdesigned, overanimated, or colorful without purpose.

---

## Amendment Rules

- Amendments require an explicit proposal, impact note, and version bump.
- **MAJOR**: remove/redefine a principle or identity guard.
- **MINOR**: add a principle/section or materially expand guidance.
- **PATCH**: clarify wording without changing meaning.
- Update `LAST_AMENDED_DATE` and the Sync Impact Report in `.specify/memory/constitution.md`.
- Propagate changes into plan/spec/tasks templates when gates change.

---

## Compliance

- Specs MUST include a Constitution alignment note for trust, privacy, and mobile-first UX.
- Plans MUST pass the Constitution Check gate before Phase 0 research completes.
- Tasks MUST include trust/safety, a11y, and performance work when the feature touches those surfaces.
- PRs that violate Non-Negotiable Rules MUST be rejected.
