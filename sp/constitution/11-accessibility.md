# 11 — Accessibility Rules

## Mandate

Accessibility is part of trust. If someone cannot perceive, operate, or understand the UI, the product has failed them.

Target: **WCAG 2.2 AA** minimum for all user-facing flows. AAA preferred for primary reading text.

---

## Non-Negotiable A11y Rules

1. All interactive controls are keyboard reachable (web) and focus-visible.
2. Focus order follows visual reading order.
3. Focus is trapped correctly in dialogs/sheets and restored on close.
4. Every meaningful image/icon has an accessible name; decorative content is hidden from AT.
5. Color is never the only status indicator.
6. Contrast meets AA for text and essential UI.
7. Hit targets meet touch minimums (48×48).
8. Form inputs have visible labels and announced errors.
9. Dynamic updates use appropriate live regions without spam.
10. `prefers-reduced-motion` is honored.
11. Text resize to 200% must not clip critical content (web).
12. Safety actions remain accessible under all themes/states.

---

## Screen Reader

- Use semantic elements before ARIA.
- ARIA only when semantics are insufficient.
- Announce state changes for requests (sent/accepted/declined) succinctly.
- Avoid tab-index > 0.

---

## Motion & Vestibular

- No large parallax.
- No flashing content.
- Sheets/pages provide reduced-motion alternatives.

---

## Inclusive Content

- Plain language.
- Avoid idioms that don’t localize.
- Don’t rely on gendered assumptions in copy.
- Error messages must be specific and actionable.

---

## Testing Requirements

For UI-changing PRs touching critical flows:

- Keyboard pass (web)
- Screen reader smoke (VoiceOver/TalkBack as available)
- Contrast check for new tokens/components
- Automated a11y checks in CI for design system and critical screens

---

## A11y DO / DON'T

**DO**

- Build a11y into primitives in the Design System.
- Pair icons with text for primary nav and safety.

**DON'T**

- Don’t ship custom controls without keyboard support.
- Don’t use placeholder-as-label.
- Don’t suppress focus outlines without a better visible substitute.
