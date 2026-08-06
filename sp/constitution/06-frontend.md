# 06 — Frontend Engineering Standards

## Mandate

Frontend ships the feeling of trust: instant, calm, thumb-friendly, accessible, and faithful to the Design System.

Mobile-first is an engineering constraint, not a slogan.

---

## Architecture Rules

1. **UI kit first** — screens compose `packages/ui` primitives.
2. **Feature modules** — route/circle/inbox/safety/profile own screens + hooks + local state.
3. **Server state** vs **UI state** clearly separated (e.g., query cache vs component state).
4. **Domain logic** shared via `packages/domain` — not duplicated in widgets.
5. **No circular imports** across features.

---

## Rendering & State

- Prefer predictable unidirectional data flow.
- Avoid global state for local UI.
- Cache server data with explicit TTL/invalidation for matches, requests, profiles.
- Optimistic updates only with rollback + user-visible error.
- Forms: controlled where validation needs visibility; preserve drafts in multi-step flows.

---

## Styling Rules

- Tokens only — no raw hex/px in feature code.
- Prefer CSS variables + composable styles (CSS Modules / modern CSS). Avoid runtime CSS-in-JS that harms performance unless justified by ADR.
- No Bootstrap / generic UI kit look.
- Dark patterns in CSS (hidden overflow tricks that clip focus rings) are forbidden.
- Responsive via mobile-first media queries using breakpoint tokens.

---

## Component Engineering

| Rule | Detail |
|------|--------|
| Reuse | Duplicate JSX thrice → extract |
| Props | Explicit variants; avoid boolean prop explosion |
| A11y | Keyboard, roles, names in the primitive |
| Test IDs | Stable `data-testid` only where E2E needs them |
| i18n | No hardcoded user strings in primitives when localization is active |

---

## Navigation & Routing

- Deep links for requests, circles, safety flows.
- Guards for auth and verification gates with calm redirect messaging.
- Back stack integrity on mobile web / native wrappers.
- Lazy-load non-critical routes; never lazy-load critical safety exit UI.

---

## Client Performance Budgets

See also [`10-performance.md`](./10-performance.md).

| Metric | Budget |
|--------|--------|
| Interaction feedback | ≤ 100ms |
| Route transition (cached) | ≤ 300ms perceived |
| JS initial (mobile) | Keep lean; defer non-critical |
| Images | Responsive, compressed, explicit dimensions |
| Lists | Virtualize above ~50 rows |

### DO

- Skeleton on first paint of structured screens.
- Prefetch next likely step in habitual flows (e.g., today’s commute).
- Measure on mid-tier Android devices, not only flagship iPhones.

### DON'T

- Don’t ship megabyte illustration packs on critical path.
- Don’t block input on non-critical analytics.
- Don’t animate layout thrash.

---

## Forms & Validation (Client)

- Schema-shared with API when possible.
- Inline errors; focus first invalid field.
- Disable double-submit; keep button width stable.
- Mask sensitive fields appropriately; never log PII from client.

---

## Offline / Flaky Network

- Explicit connection status when actions fail.
- Queue non-critical writes only if conflict resolution is defined.
- Safety actions must surface failure clearly — never silent.

---

## Analytics on Client

- Event names stable and documented.
- No PII in event properties (raw phone, exact home address).
- Respect consent and OS-level ATT/analytics settings.
- Analytics must not gate UX.

---

## Frontend DO / DON'T

**DO**

- Design System components only.
- Mobile thumb layouts first.
- Honor reduced motion.
- Fail calmly with recovery actions.

**DON'T**

- Don’t invent one-off buttons/inputs.
- Don’t use purple neon gradients.
- Don’t trap users in modal hell.
- Don’t depend on hover.
- Don’t put critical actions behind hamburger menus on mobile.
