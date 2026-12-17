# CommuCircle — Mobile QA Baseline (before fixes)

**Date:** 2026-12-02/03 · **Branch:** `feat/malir-cantt-geo` @ 81ea7d9 · **Build:** `next build` production, served by `next start` on :3100, API :3001, Postgres (Docker) :5433.
**Evidence:** `Docs/mobile-qa/baseline/` (device captures, width captures, journey screenshots, journey videos, raw JSON).

> Every device below is an **emulated** configuration in Playwright, not a physical phone.
> iPhone/iPad = Playwright WebKit build on Windows (closest engine to iOS Safari — *not* Safari itself).
> Android = Chromium with mobile UA, touch and DPR. Firefox = Gecko engine at a phone viewport (no mobile UA/touch).

## Stack inventory

| Item | Value |
|---|---|
| Monorepo | pnpm 9 workspaces: `apps/web`, `apps/admin`, `apps/mobile`, `services/api` (NestJS + Prisma), `services/maps-api` (FastAPI), `packages/ui`, `packages/domain`, `packages/api-client` |
| Next.js / React | 16.4.6 (App Router, webpack build) / 19.2.4 |
| Styling | Tailwind CSS 4 (`@tailwindcss/postcss`), design tokens in `packages/ui/src/styles`, `tw-animate-css`, framer-motion 12 |
| Breakpoints | Tailwind defaults (sm 640, md 768, lg 1024, xl 1280). Global: inputs ≥16px below 640px (iOS zoom guard); `html, body { overflow-x: clip }` |
| Maps | MapLibre GL 6.4.1 (maps-lab, route builder), Leaflet + Carto tiles (dashboard /join, walking), Google Maps optional |
| Navigation | Marketing: `components/marketing/site-header.tsx` (hamburger < lg) + footer. App: `features/dashboard/dashboard-shell.tsx` (sidebar ≥ lg, fixed bottom nav < lg, 4 primary tabs + "More" sheet). Rider discovery: inline header tabs |
| Route groups | (marketing) 12 pages · (auth) 4 · (onboarding) 12 · (planner) 10 · (admin) 3 · misc 3 (`/share/route`, `/mobility-preview`, `/maps-lab`) |
| Dashboard tabs (`/join?tab=`) | home, find, my-routes, chat (Connect), driver, requests, schedule, history, savings, walking, need-driver, wallet, reviews, leaderboard, profile, settings; driver `/dashboard?tab=` home, requests, riders, profile |
| Existing tests | Web: 10 `node:test` files (72 tests). API: 225 `node:test` tests. No browser/E2E suite existed before this audit |

## How the baseline was measured

* `scripts/mobile-qa/audit.py widths` — Chromium, widths 320, 360, 375, 390, 393, 412, 430, 480, 540, 768, 820, 1024 × 62 routes (public + authenticated as a throwaway rider account), full-page scroll, element-level probe (`probe.js`).
* `scripts/mobile-qa/audit.py devices` — 20 device configurations × 19 core routes, viewport screenshot each.
* `scripts/mobile-qa/journeys.py` — scripted user journeys with screenshots + video on iPhone SE (WebKit), Pixel 7 (Chromium), Firefox @360.
* Because `html/body` use `overflow-x: clip`, page-level horizontal scroll is *masked*; the probe therefore reports **elements** whose box extends past the viewport (maps, `aria-hidden` decoration and intentionally clipped carousels excluded).
* Touch targets: flagged below **24×24 CSS px** (WCAG 2.2 SC 2.5.8 AA); inline text links exempt; a checkbox's `<label>` counts as its hit area.

### Test-environment caveats found during the baseline (not app bugs)

1. **Refresh-token reuse detection** (correct security behaviour) revoked the session when parallel browser contexts replayed one saved cookie jar. The harness now signs each context in separately from a pool of test accounts.
2. **Local API process crashed** near the end of the width sweep (`nest --watch` recompiled after the API unit tests ran, then failed in tree-kill). Samples taken while it was down (HTTP 500 from the `/v1` proxy) are **excluded** below; for authenticated routes that leaves widths 320–430.
3. **Headless WebKit on Windows** runs `requestAnimationFrame` at ~1–3 fps, so Playwright's "stable" check stalls and framer-motion entrance animations can be captured mid-way. Journeys force-tap on WebKit; WebKit screenshots of animated sections may look faded.
4. **Register rate limit** (8 / 15 min / IP) stopped the third device's sign-up journey in the baseline run.

## Route-by-route baseline (width sweep)

"Lands on" shows where a fully-onboarded **rider** test account ends up: onboarding/driver-only pages correctly redirect to `/join`; `/admin*` redirects non-admins to `/`.

| Route | Auth | HTTP | Lands on (test rider) | Widths measured | Overflow | Clipped text | Small targets (<24px, max/page) | Unnamed controls / unlabeled inputs (max) | Result |
|---|---|---|---|---|---|---|---|---|---|
| `/` | no | 200 | / | 12 | - | - | 10 | - | ISSUES |
| `/about` | no | 200 | /about | 12 | - | - | 10 | - | ISSUES |
| `/safety` | no | 200 | /safety | 12 | - | - | 10 | - | ISSUES |
| `/companies` | no | 200 | /companies | 12 | - | [320] | 10 | - | ISSUES |
| `/universities` | no | 200 | /universities | 12 | - | [320] | 10 | - | ISSUES |
| `/faq` | no | 200 | /faq | 12 | - | - | 10 | - | ISSUES |
| `/contact` | no | 200 | /contact | 12 | - | - | 10 | - | ISSUES |
| `/careers` | no | 200 | /careers | 10 | - | - | 10 | - | ISSUES |
| `/careers/junior-social-media-content-creator` | no | 200 | /careers/junior-social-media-content-creator | 10 | - | - | 12 | - | ISSUES |
| `/careers/junior-social-media-content-creator/apply` | no | 200 | /careers/junior-social-media-content-creator/apply | 10 | - | - | 12 | - | ISSUES |
| `/privacy` | no | 200 | /privacy | 12 | - | - | 10 | - | ISSUES |
| `/terms` | no | 200 | /terms | 12 | - | - | 10 | - | ISSUES |
| `/sign-in` | no | 200 | /sign-in | 12 | - | - | 2 | 1 | ISSUES |
| `/sign-up` | no | 200 | /sign-up | 12 | - | - | 2 | 1 | ISSUES |
| `/forgot-password` | no | 200 | /forgot-password | 12 | - | - | 1 | 1 | ISSUES |
| `/reset-password` | no | 200 | /reset-password | 12 | - | - | 1 | 1 | ISSUES |
| `/share/route` | no | 200 | /share/route | 12 | - | - | - | - | PASS |
| `/mobility-preview` | no | 200 | /mobility-preview | 12 | - | - | - | - | PASS |
| `/maps-lab` | no | 200 | /maps-lab | 7 | - | - | 2 | 2 | ISSUES |
| `/this-route-does-not-exist` | no | 404 | /this-route-does-not-exist | 12 | - | - | 10 | - | ISSUES |
| `/onboarding` | yes | 200 | /join | 5 | - | - | - | - | PASS |
| `/onboarding/verify-email` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/onboarding/consents` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/onboarding/rider` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/onboarding/driver` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/onboarding/find-seat` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/onboarding/share-car` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/onboarding/weekly-schedule` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/onboarding/ready` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/pre-launch` | yes | 200 | /sign-in | 12 | - | - | 2 | 1 | ISSUES |
| `/rides` | yes | 200 | /rides | 6 | - | - | 1 | - | ISSUES |
| `/rides/requests` | yes | 200 | /rides/requests | 6 | - | - | - | - | PASS |
| `/dashboard` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/join` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/join/profile` | yes | 200 | /join/profile | 6 | - | - | - | - | PASS |
| `/rider` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/routes` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/routes/new` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/schedule` | yes | 200 | /schedule | 6 | - | - | 2 | - | ISSUES |
| `/setup` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/captain-setup` | yes | 200 | /captain-setup | 6 | - | [320] | - | - | ISSUES |
| `/admin` | yes | 200 | / | 6 | - | - | 10 | - | ISSUES |
| `/admin/careers` | yes | 200 | / | 6 | - | - | 10 | - | ISSUES |
| `/admin/pricing` | yes | 200 | / | 6 | - | - | 10 | - | ISSUES |
| `/join?tab=find` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/join?tab=my-routes` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/join?tab=chat` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/join?tab=driver` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/join?tab=requests` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/join?tab=schedule` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/join?tab=history` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/join?tab=savings` | yes | 200 | /join | 6 | - | - | 1 | 5 | ISSUES |
| `/join?tab=walking` | yes | 200 | /join | 6 | - | - | 1 | 2 | ISSUES |
| `/join?tab=need-driver` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/join?tab=wallet` | yes | 200 | /join | 5 | - | - | - | - | PASS |
| `/join?tab=reviews` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/join?tab=leaderboard` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/join?tab=profile` | yes | 200 | /join | 5 | - | - | - | - | PASS |
| `/join?tab=settings` | yes | 200 | /join | 6 | - | - | - | 3 | ISSUES |
| `/dashboard?tab=requests` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/dashboard?tab=riders` | yes | 200 | /join | 6 | - | - | - | - | PASS |
| `/dashboard?tab=profile` | yes | 200 | /join | 5 | - | - | - | - | PASS |

## Baseline findings (verified)

| ID | Sev | Where | Finding |
|---|---|---|---|
| MQ-01 | P2 | Footer on every marketing page, all devices | Footer nav links and e-mail link are 21px tall (below 24px WCAG minimum, far below 44px) |
| MQ-02 | P2 | `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` | Back-arrow link has **no accessible name** on phones ("Back to home" text is `display:none` below 640px) |
| MQ-03 | P2 | `/sign-in` | "Forgot password?" 101×18 and "Keep me signed in" row 22px tall |
| MQ-04 | P3 | `/forgot-password`, `/reset-password` | "Back to sign in" link 22px tall |
| MQ-05 | P2 | `/companies`, `/universities`, `/captain-setup` @320px | Primary CTA labels clipped ("Discuss your workplace circle", "Start a campus conversation", "Become a Captain"): shared Button is `whitespace-nowrap overflow-hidden` |
| MQ-06 | P2 | `/rides` (Find a seat) | Header links Home/Find/Requests/Profile and "Out" are 20px tall; "Out" gives screen readers no hint it signs out |
| MQ-07 | P2 | `/rides`, route builder | Location search inputs `#discover-home` / `#discover-dest` labelled only by placeholder (visible label not associated) |
| MQ-08 | P2 | `/join?tab=walking`, `/join?tab=settings` | Toggle switches (`role=switch`) have no accessible name |
| MQ-09 | P3 | walking, savings, discovery radius, stop radius | Range sliders unlabeled for AT; native slider row only ~16px tall |
| MQ-10 | P3 | `/schedule` | "Save draft" and "Back to profile" text buttons 20px tall |
| MQ-11 | P3 | Dashboard chrome | 10px labels (bottom-nav captions, header subtitle, map legend) — below 12px guideline; matches iOS tab-bar convention, left as-is |
| MQ-12 | P3 | `/pre-launch` (post-launch) | Signed-in users are redirected to `/sign-in`, and the sign-in page does not forward an existing session |
| MQ-13 | P3 | Walking map | Leaflet markers exposed as unnamed interactive elements (16–22px) |

**No horizontal overflow** was found on any route at any width from 320 to 1024, or on any of the 20 device configurations. No route returned an error status (the 404 page returns 404 by design).
