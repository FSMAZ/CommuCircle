# @commucircle/ui

CommuCircle Design System — tokens and reusable components.

## Install (workspace)

```ts
import "@commucircle/ui/styles.css";
import { Button, ThemeProvider } from "@commucircle/ui";
```

## Architecture

| Layer | Location | Rule |
| --- | --- | --- |
| Primitives | `src/styles/tokens.css` (`--cc-*`) | Only place brand hex lives |
| Semantic | `--color-*`, `--space-*`, `--radius-*`, … | Components consume these |
| Components | `src/components/*` | Never hardcode color/spacing |
| JS mirrors | `src/tokens/index.ts` | Docs + programmatic access |

## Themes

- Light: warm paper canvas (`data-theme="light"`)
- Dark: warm charcoal (`data-theme="dark"`) — not neon / pure black

Use `ThemeProvider` to toggle; default is light.

## Design language

Human-first, calm, trustworthy. Inspired by Apple / Linear / Notion restraint — original CommuCircle palette (teal brand, terracotta accent sparingly).

Avoid: purple gradients, neon, glassmorphism overload, generic SaaS chrome, ChatGPT-style chat shells.

## Token catalogs

- **Color** — primitives + semantic (bg/fg/brand/status)
- **Typography** — Source Serif 4 (display), DM Sans (UI), IBM Plex Mono
- **Spacing** — 4px base (`--space-1` … `--space-20`)
- **Radius** — sm → xl + full + control
- **Elevation** — `--elev-0` … `--elev-3` (matte shadows)
- **Motion / transitions** — durations, easings, composed transitions; respects `prefers-reduced-motion`
- **Z-index** — base → toast → max
- **Breakpoints** — md 768 / lg 1024 / xl 1440
- **Containers** — xs → lg; product max width defaults to `--container-md`

## Layout rules

- Mobile-first; 4 / 8 / 12 column mental model via gutters
- Page padding: `--space-page-x` (md: `--space-page-x-md`)
- Cards only for interactive objects
- Bottom nav ≤ 5 destinations; labels under icons
- Touch targets ≥ `--touch-min` (48px)

## Icon guidelines

- Library: Lucide
- Default size 24px; inline 20px
- Stroke ~1.85; rounded line ends
- Color via currentColor / semantic text tokens — never neon fills

## Components

Button, Input, Textarea, Select, Search, Avatar, Badge, Card, Sheet, Modal/Dialog, Drawer, Tabs, Bottom Navigation, Navigation Bar, FAB, Ride/User/Company cards, Verification Badge, Skeletons, Empty States, Toast, Alert.
