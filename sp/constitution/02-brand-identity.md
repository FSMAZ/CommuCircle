# 02 — Brand Identity

## Brand Essence

**Name**: CommuCircle  
**Essence**: A trusted circle for the people who already share your road.  
**Promise**: Arrive together — safely, calmly, as humans.

---

## Brand Personality

| Pillar | Meaning | Product consequence |
|--------|---------|---------------------|
| Trustworthy | Steady, honest, protective | Clear trust signals; no hype |
| Warm | Welcoming without being childish | Soft language; human illustration |
| Premium | Quiet quality, not luxury flex | Restraint in color, type, motion |
| Local | Grounded in real routes and routines | Specific places/times over abstractions |
| Modern | Contemporary craft, not trend-chasing | Timeless UI, not seasonal fads |
| Human | People before systems | Faces, names, and clarity over tech jargon |

### Brand Archetype

**The Guardian Neighbor** — protective, familiar, practical, never preachy.

---

## Visual Identity

### Atmosphere

Interfaces must feel like a well-lit morning commute: warm light, clear air, quiet confidence. Not a nightclub. Not a fintech dashboard. Not a neon startup landing page.

### Material Metaphor

Soft paper + warm stone + clear glass (subtle). Surfaces are matte-first. Depth comes from spacing and hierarchy, not heavy shadows.

### Imagery Rules

- Prefer real human commute context: sidewalks, shared cars, campus gates, quiet roads at dawn.
- Faces must feel diverse, natural, unposed when possible.
- Avoid stock “handshake over laptop” corporate imagery.
- Avoid cyberpunk, holograms, glowing maps, and AI-surreal art as brand defaults.

### DO

- Use photography/illustration that shows people in transit contexts.
- Keep brand mark calm and legible at 24px.
- Let whitespace carry premium feeling.

### DON'T

- Don't use purple/neon startup palettes.
- Don't cover heroes with floating badges and promo chips.
- Don't use generic gradient mesh backgrounds as the brand idea.
- Don't use emoji as brand identity.

---

## Color Philosophy

Colors must feel timeless, warm, professional, and calm. Choose pigments that could belong in a thoughtfully designed transit wayfinding system — not a crypto app.

### Forbidden Defaults

MUST NOT use as brand primaries or dominant accents:

- Purple / violet / indigo startup clichés
- Neon blue, neon pink, electric cyan
- Random multi-stop gradients
- Cyberpunk palettes
- Glassmorphism as a default aesthetic

### Canonical Palette (Timeless)

Use CSS variables / design tokens exclusively. Hex values below are the source of truth until a formal brand book revises them via Constitution amendment.

| Token | Value | Role |
|-------|-------|------|
| `--color-ink` | `#1C1917` | Primary text (warm near-black) |
| `--color-ink-secondary` | `#57534E` | Secondary text |
| `--color-ink-muted` | `#78716C` | Tertiary / meta |
| `--color-canvas` | `#FAF7F2` | App background (warm paper) |
| `--color-surface` | `#FFFFFF` | Elevated surface |
| `--color-surface-muted` | `#F5F0E8` | Subtle sections |
| `--color-line` | `#E7E0D6` | Borders / dividers |
| `--color-brand` | `#0F5C4C` | Primary brand (deep teal-forest) |
| `--color-brand-hover` | `#0B4A3D` | Brand pressed/hover |
| `--color-brand-subtle` | `#E6F2EE` | Brand soft fill |
| `--color-accent` | `#C46A3A` | Warm terracotta accent (sparingly) |
| `--color-accent-subtle` | `#F8EDE6` | Accent soft fill |
| `--color-success` | `#2F6F4E` | Success |
| `--color-warning` | `#A16207` | Warning |
| `--color-danger` | `#B42318` | Danger / safety-critical |
| `--color-info` | `#1F4E5F` | Informational (deep slate-teal, not neon) |
| `--color-focus` | `#0F5C4C` | Focus ring base |

### Color Usage Rules

1. **Brand teal** is the primary action color.
2. **Terracotta accent** is for emphasis moments only (max ~5% of UI chrome).
3. Neutrals carry most of the interface.
4. Danger red is reserved for safety, destructive, and errors — never decoration.
5. Gradients, if used at all, are subtle (≤2 stops, low contrast) and never the identity.
6. Dark mode, if introduced later, MUST preserve warm neutrality and the same semantic roles — via amendment.

### Contrast

- Body text on canvas/surface: WCAG AA minimum; AAA preferred for primary reading.
- Interactive text/icons: AA for normal text, AA for UI components.

---

## Typography Rules

### Font Stack

Premium, human, distinctive — not Inter/Roboto/Arial as brand voice.

| Role | Family | Fallback |
|------|--------|----------|
| Display / Brand | `"Source Serif 4"` | `Georgia, serif` |
| UI / Body | `"DM Sans"` | `system-ui, sans-serif` |
| Mono / Data | `"IBM Plex Mono"` | `ui-monospace, monospace` |

Load via self-hosting preferred; privacy-respecting CDN acceptable. No unnecessary font weights.

### Allowed Weights

- Serif: 600 (display), 400 (rare long-form)
- Sans: 400, 500, 600
- Mono: 400, 500

### Scale (Mobile-first rem @ 16px root)

| Token | Size | Line height | Use |
|-------|------|-------------|-----|
| `--text-xs` | 12px | 16px | Meta, timestamps |
| `--text-sm` | 14px | 20px | Secondary UI |
| `--text-md` | 16px | 24px | Body default |
| `--text-lg` | 18px | 28px | Emphasized body |
| `--text-xl` | 22px | 30px | Section titles |
| `--text-2xl` | 28px | 34px | Screen titles |
| `--text-3xl` | 34px | 40px | Rare display |

### Type Rules

**DO**

- Use serif for brand moments and primary screen titles sparingly.
- Use sans for all functional UI.
- Prefer sentence case for buttons and labels.
- Keep line length ~30–45 characters on mobile for reading blocks.

**DON'T**

- Don't use all-caps for long labels.
- Don't mix more than two type families on one screen (mono is third for data only).
- Don't auto-shrink text to fit; rewrite or reflow.
- Don't use letter-spacing gimmicks for “luxury.”

---

## Brand Mark & Naming

- Product name in UI: **CommuCircle** (one word, capital C twice).
- Never abbreviate to “CC” in user-facing copy except tight icon contexts with accessible name.
- Logo clear space: ≥ wordmark height on all sides.
- Do not place the mark on noisy photography without a calm scrim.

---

## Brand Test (Mandatory)

Remove the navigation. If the first viewport could belong to another brand, branding is too weak **or** too generic. Fix identity — do not add clutter.
