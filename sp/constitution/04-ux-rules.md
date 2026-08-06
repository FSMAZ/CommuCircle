# 04 — UX Rules

## UX North Star

Reduce anxiety. Make the next safe action obvious. Design for one hand, one job, one calm breath.

---

## Spacing Rules

- Use only the 4px spacing scale in [`03-design-system.md`](./03-design-system.md).
- Screen padding default: `--space-4` (16px); comfortable sections: `--space-6` / `--space-8`.
- Related items: tighter (`--space-2`–`--space-3`). Distinct groups: `--space-6`+.
- Whitespace is a feature — do not fill it with badges, chips, or promos.
- Vertical rhythm > decorative dividers. Use dividers only when grouping fails.

---

## Grid Rules

### Mobile (default)

- Single column.
- Content width: full minus page padding.
- Lists: consistent row height patterns; align leading icons/avatars to a vertical rail.

### Tablet / Desktop (adaptation)

- Max content width for reading/action flows: **720px** centered, or **1120px** for multi-pane dashboards if ever needed.
- Prefer one primary column + optional complementary column — never dense newspaper grids.
- Gutters: 16 / 24 / 32 depending on breakpoint — tokenized.

No 12-column complexity for commute flows. If a designer needs a complex grid, the UX is probably wrong.

---

## Layout Rules

### One Job Per Screen

Each view declares:

1. Primary purpose (one sentence)
2. Primary action (one)
3. Secondary actions (≤ 2 visible)

### First Viewport Budget (promotional / landing only)

Brand, one headline, one supporting sentence, one CTA group, one dominant visual. No stats strips, schedules, address blocks, or promo chips in the first viewport.

### App Shell

- Persistent bottom nav on primary tabs.
- Top bar: title + optional single utility action.
- Avoid dual competing nav systems.

### Hierarchy

1. Status / safety (if active)
2. Title
3. Core content
4. Primary action
5. Secondary meta

---

## Responsive Rules (Mobile First — Non-Negotiable)

1. **Design mobile first. Desktop is an adaptation.**
2. Breakpoints are enhancements, not redesigns from desktop down.
3. Touch targets and thumb zones remain correct at every width.
4. Layouts MUST feel intentional at 320, 375, 390, 414, 768, 1024, 1440.
5. Never stretch components awkwardly; reflow, stack, or relocate.
6. Never compress by shrinking type below scale minimums.
7. Tables of data become stacked lists on mobile.
8. Hover-only actions are forbidden as the only path.

### Breakpoint Tokens

| Token | Min width | Intent |
|-------|-----------|--------|
| `--bp-sm` | 0 | Phone default |
| `--bp-md` | 768px | Tablet adaptation |
| `--bp-lg` | 1024px | Desktop adaptation |
| `--bp-xl` | 1440px | Wide desktop |

---

## Animation Philosophy

Motion exists to explain — never to decorate.

### Qualities

Premium. Expensive. Calm. Purposeful.

### Timing

| Type | Duration | Easing |
|------|----------|--------|
| Micro (press, toggle) | 120–160ms | standard ease-out |
| Small transition | 180–240ms | ease-in-out |
| Sheet/page | 240–320ms | emphasized ease |
| Never | >400ms for routine UI | — |

### Allowed Motions

- Feedback on press
- State change (expand/collapse)
- Enter/exit of sheets
- Page transitions that preserve orientation
- Skeleton shimmer (subtle)

### Forbidden Motions

- Bounce/elastic gimmicks
- Confetti / particle systems
- Parallax for its own sake
- Auto-playing attention-grabbing loops
- Flashy color pulses

### Reduced Motion

Honor `prefers-reduced-motion`: replace with fades/cuts; no large spatial movement.

---

## Interaction Rules

- Every tap has visible feedback ≤ 100ms.
- Destructive actions require confirmation.
- Optimistic UI allowed only when rollback is clean and safe.
- Don’t steal focus while the user is typing.
- Preserve scroll position on return from detail views.
- Idempotent primary actions when double-tapped (pay/request/send).

---

## Touch Rules

- Minimum target: **48×48px** (44px absolute floor only for dense meta controls with expanded hit area).
- Primary CTAs in thumb zone (bottom half) on mobile.
- Avoid top-corner-only critical actions.
- Adequate spacing between conflicting actions (≥ 8px).
- Dead zones for swipe gestures must not eat primary taps.

---

## Gesture Rules

| Gesture | Use |
|---------|-----|
| Tap | Primary selection/activation |
| Swipe down | Dismiss sheet |
| Swipe left/right on list row | Optional secondary actions with visible buttons alternative |
| Pull to refresh | Lists only; not safety-critical timelines without care |
| Long press | Only with visible tip/alternative; never exclusive |

**DON'T**

- Don’t invent custom gestures without onboarding + alternatives.
- Don’t require multi-finger gestures.
- Don’t hide delete exclusively behind swipe.

---

## Content & Microcopy UX

- Prefer verbs users recognize: Request, Accept, Decline, Share route, Report.
- Timestamps relative + absolute on detail.
- Use local language patterns when localized; never machine-tone.
- Safety copy is serious, short, and specific.

---

## Trust UX Patterns

Surfaces that involve people MUST show:

- Who (name + avatar)
- Why relevant (shared route/time)
- What happens next
- How to exit / report

No anonymous mystery matching without clear consent model defined in spec.
