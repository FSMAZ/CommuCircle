# 03 — Design System

## Mandate

Every UI element belongs to the Design System.  
No one-off components. No duplicated UI. No “just this screen” exceptions without a tokenized path to reuse.

Source of visual truth: tokens in code + this Constitution. Figma (or equivalent) must mirror tokens — code wins on conflict for shipped product.

---

## Design Token Rules

### Token Layers

1. **Primitive** — raw values (`color-ink`, `space-16`, `radius-12`)
2. **Semantic** — intent (`color-text-primary`, `space-section`, `radius-control`)
3. **Component** — scoped (`button-padding-x`, `input-height-md`)

### Rules

- MUST reference semantic/component tokens in UI code — never hardcode hex/px except inside token definitions.
- MUST name tokens by purpose, not appearance (`color-danger` not `color-red-500` in app code).
- MUST document new tokens in the same PR that introduces them.
- MUST NOT invent shadow/radius/color outside the scales below without Constitution amendment.

### Spacing Scale

Base unit: **4px**.

| Token | Value |
|-------|-------|
| `--space-0` | 0 |
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 20px |
| `--space-6` | 24px |
| `--space-8` | 32px |
| `--space-10` | 40px |
| `--space-12` | 48px |
| `--space-16` | 64px |

### Radius Scale

| Token | Value | Use |
|-------|-------|-----|
| `--radius-sm` | 8px | Inputs, small chips |
| `--radius-md` | 12px | Buttons, controls |
| `--radius-lg` | 16px | Sheets, large surfaces |
| `--radius-xl` | 24px | Rare hero containers |
| `--radius-full` | 9999px | Avatars only (not buttons by default) |

### Elevation

Prefer border + spacing over shadow.

| Token | Value | Use |
|-------|-------|-----|
| `--elev-0` | none | Flat |
| `--elev-1` | `0 1px 2px rgba(28,25,23,0.06)` | Subtle lift |
| `--elev-2` | `0 8px 24px rgba(28,25,23,0.10)` | Sheets/modals |

No multi-layer neon glows.

---

## Component Rules

### Non-Negotiable

1. Build once in the design system package/directory; consume everywhere.
2. Components expose variants via props/tokens — not copy-paste forks.
3. Every component documents: purpose, variants, a11y, DO/DON'T.
4. Visual changes ship through the system, not feature silos.
5. If a screen needs a new pattern twice, extract it immediately.

### Composition

- Prefer composition over mega-props.
- Keep business logic out of pure UI primitives.
- Feature components may compose primitives; they must not restyle primitives ad hoc.

---

## Button Rules

### Variants

| Variant | Use |
|---------|-----|
| `primary` | One primary action per view |
| `secondary` | Alternative action |
| `tertiary` / `ghost` | Low-emphasis |
| `danger` | Destructive / safety-critical confirmations |
| `link` | Inline textual navigation (sparingly) |

### Specs

- Min height: **48px** (touch).
- Min width for icon-only: **48×48**.
- Corner radius: `--radius-md` (not pill by default).
- Label: sentence case, ≤ 3 words when possible.
- Loading: replace label with spinner; keep button width stable; disable duplicate submits.

### DO

- One primary button per screen region.
- Show disabled reason via helper text when useful.
- Use danger styling only for destructive intent.

### DON'T

- Don't use pill clusters of equal primary buttons.
- Don't use icons without labels for ambiguous actions.
- Don't animate buttons with bounce/spring gimmicks.

---

## Input Rules

- Min height: **48px**.
- Label always visible (not placeholder-only).
- Placeholder: example format only, never the only label.
- Helper text below; error text replaces helper in error state.
- Keyboard type must match field (tel, email, numeric OTP).
- Autofill attributes required where applicable.
- Never clear user input on soft errors.

---

## Form Rules

1. Ask only what the step needs.
2. Group related fields; one column on mobile.
3. Validate on blur + on submit; never only on submit for long forms.
4. Preserve input on navigation within a flow (draft state).
5. Explain sensitive fields (phone, ID, route home/work) inline.
6. Primary CTA pinned in thumb zone for multi-step flows (sticky footer pattern).
7. Never use multi-column dense forms on mobile.

---

## Card Rules

**Default: no cards.**

Cards are allowed only when they are the container for a distinct interactive unit (e.g., a match invitation requiring accept/decline).

### When Cards Are Allowed

- The content is an actionable object.
- Removing border/background/radius would harm comprehension of interaction boundaries.

### When Forbidden

- Hero sections
- Static marketing blocks
- Nesting cards in cards
- Using cards to fake layout structure

Allowed card radius: `--radius-lg`. Border: `--color-line`. Shadow: prefer none or `--elev-1`.

---

## Modal Rules

Use modals rarely — for focused, blocking decisions only.

- One question, one primary action, one dismiss path.
- Must trap focus; restore focus on close.
- Must have explicit close control + scrim dismiss only if action is non-destructive.
- Max width on large screens; full-width sheet preferred on mobile (see Bottom Sheet).

**DON'T**: stack modals; use modals for primary navigation; auto-open marketing modals.

---

## Bottom Sheet Rules

Preferred mobile pattern for contextual tasks.

| Property | Rule |
|----------|------|
| Detents | Content-sized + optional mid/full |
| Dismiss | Swipe down + explicit close |
| Scrim | Required; `rgba(28,25,23,0.4)` |
| Primary actions | Inside sheet, thumb-reachable |
| Height | Never cover status/safety-critical app chrome without reason |

Use sheets for filters, confirmations, short forms. Use full screens for complex multi-step flows.

---

## Navigation Rules

- Mobile: bottom tabs for top-level destinations (max 5).
- Labels always present under tab icons.
- Active state via brand color + weight — not neon indicators.
- Back behavior must be predictable; never trap users.
- Deep links restore meaningful state with clear fallback home.
- Hide secondary destinations in profile/settings — not in competing top nav.

Primary destinations (product default): Home/Circle, Routes, Inbox/Requests, Safety/Help, Profile — exact IA may evolve but count and clarity rules stand.

---

## Icon Rules

- Style: simple line icons, 1.75–2px stroke, rounded joins.
- Optical size: 24px default touch UI; 20px inline with text.
- Icons MUST have accessible names when meaningful; decorative icons `aria-hidden`.
- Do not mix filled/outline randomly; prefer outline by default, filled for selected.
- Never use icons as the only indicator for critical safety status — pair with text.

---

## Illustration Rules

- Purpose: reassure, explain empty/onboarding — not decorate every screen.
- Style: warm, flat/soft geometric, human, calm. Limited palette from brand tokens.
- No 3D chrome, no neon, no mascot spam.
- One illustration concept per empty/onboarding moment.
- Always provide text that stands alone if illustration fails to load.

---

## Avatar Rules

- Shape: circle.
- Sizes: 24 / 32 / 40 / 56 / 72.
- Fallback: initials on `--color-brand-subtle` with `--color-brand` text.
- Trust/verification indicators are separate badges — never redraw the avatar crop oddly.
- Group avatars: max 3 visible + count overflow.
- Alt text: person’s name when relevant; empty alt when purely decorative adjacent to name.

---

## Empty State Rules

Must include:

1. Clear title (what’s missing)
2. One sentence why it matters
3. One primary action
4. Optional calm illustration

Never blame the user. Never use humor that undercuts safety.

---

## Loading Rules

- Prefer skeletons for content-structured views.
- Prefer inline spinners for local actions (button, list refresh).
- Full-screen loaders only for initial app bootstrap.
- Never block the whole app for a secondary panel load.
- Timeout copy after long waits with retry.

---

## Skeleton Rules

- Mirror final layout geometry.
- Use subtle shimmer on `--color-surface-muted` → `--color-line` (low contrast).
- No colorful rainbow skeletons.
- Avoid skeleton → content layout shift (reserve space).

---

## Error State Rules

- Say what failed in plain language.
- Say what the user can do next (retry, edit, contact support, safety exit).
- Preserve user input.
- Use `--color-danger` for true errors; never for warnings.
- Inline field errors adjacent to fields; page errors at top of form + focus move.

---

## Success State Rules

- Confirm the outcome, not the click (“Request sent to Ayesha”).
- Prefer inline confirmation over celebratory modals.
- No confetti, no emoji explosions.
- If next step exists, offer it immediately.

---

## Notification Rules

- Push/in-app notifications MUST be actionable and rare.
- Categories: Safety (highest), Requests/Matches, Reminders, Product updates (lowest).
- Safety notifications never batched into silence without user control review.
- Copy ≤ 2 short lines; deep link to exact context.
- No engagement bait (“You won’t believe…”).

---

## Toast Rules

- For lightweight confirmations only (≤ 4 seconds, pause on interact).
- One toast at a time.
- Not for errors that require decisions — use dialog/sheet.
- Position: above thumb nav on mobile; never obscure primary CTA.
- Include undo when an action is reversible and commonly mistaken.

---

## Dialog Rules

Dialogs = high-stakes confirmations.

Required structure:

1. Title (verb + object)
2. Consequence sentence
3. Primary action (danger style if destructive)
4. Secondary cancel

Never use yes/no alone — use specific verbs (“Leave circle”, “Cancel request”).
