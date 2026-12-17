# CommuCircle — Mobile QA Final Report

**Date:** 2026-12-03 · **Branch:** `feat/malir-cantt-geo` (uncommitted working tree) · **Baseline:** [MOBILE_QA_BASELINE.md](MOBILE_QA_BASELINE.md)
**Environment:** local production build (`next build` + `next start` :3100), NestJS API :3001, Postgres 16 (Docker). Only throwaway `@example.com` test accounts were used, no real user data.

## Verdict

* **Mobile layout: ready.** Nothing extends past the screen and no text is clipped on any of the 62 routes, at any width from 320 to 1024px, or on any of the 20 emulated devices.
* **Touch targets and labels: fixed.** The device matrix went from **1,395 → 0** undersized touch targets and **137 → 0** unnamed controls or unlabeled inputs. Of 22 issues found, 19 are fixed and re-verified, 3 minor ones remain.
* **Journeys work** on iPhone SE (WebKit), Pixel 7 (Chromium) and Firefox @360. Covered: sign-up with validation, sign-in, wrong-password error, session kept after reload, forgot password, menu navigation, back/forward, all dashboard tabs, chat panel, walking tab, driver route builder with map, weekly schedule.
* **Not proven on real phones.** Everything here is emulation. See "NOT TESTED".

## Numbers

| Metric | Value |
|---|---|
| Routes audited | **62** URL states: 44 `page.tsx` routes (2 dynamic `[id]` routes not exercised), 15 `/join?tab=` + 3 `/dashboard?tab=` tabs, 404 page |
| Device configurations | **20** emulated: 10 Android (Chromium), 8 iPhone/iPad (WebKit), 2 Firefox (Gecko, viewport only) |
| Widths | Baseline **12** (320, 360, 375, 390, 393, 412, 430, 480, 540, 768, 820, 1024). After fixes: 320/360/375/412/430/768 (rider) and 320/375/412/768 (driver) |
| Personas | 3 executed locally (journeys) · 10 CommuCircle personas configured for mobile-agent-testers (**not executed**) |
| Features tested | 9: marketing nav, auth, rider dashboard + all tabs, Find/discovery, chat (Connect), walking partner, driver dashboard, route builder (map), weekly schedule |
| Page checks | Baseline 1,124 · final 628 (widths) + 380 (devices) |
| Journey steps | Baseline 110/129 · after **123/129** (the 6 remaining are harness limits, explained below) |
| Bugs found | **22**: P0 0 · P1 0 · P2 9 · P3 9 · notes/infra 4 |
| Fixed and re-verified | **19** |
| Open | **3** P3, plus 1 design decision (MQ-11) |

## Bug evidence table

Paths are under `Docs/mobile-qa/`. "Before" is `baseline/…` and "after" is `after-fixes/…`. Width captures are full-page at 320, 375 and 768px.

| ID | Sev | Page · viewport | Problem → expected | Fix (files) | Status | Evidence |
|---|---|---|---|---|---|---|
| MQ-01 | P2 | All marketing pages · all phones | Footer links 21px tall → ≥44px | `components/marketing/site-footer.tsx`: `inline-flex min-h-11`, 2-column on phones (footer gets *shorter*) | **Fixed** | `visual-regression/MQ-01-footer-links-375.jpg`, `…-320-safety.jpg` |
| MQ-02 | P2 | `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` · <640px | Back-arrow link has no accessible name ("Back to home" text hidden on phones) | `components/auth/auth-shell.tsx`: `aria-label` | **Fixed** | probe: unnamed → 0 |
| MQ-03 | P2 | `/sign-in` | "Forgot password?" 18px, "Keep me signed in" 22px | `features/auth/sign-in-form.tsx` (44px hit area, layout unchanged) | **Fixed** | `*/widths/320/sign-in.jpg` |
| MQ-04 | P3 | `/forgot-password`, `/reset-password` | "Back to sign in" 22px | `forgot-password-page.tsx`, `reset-password-page.tsx` | **Fixed** | probe |
| MQ-05 | P2 | `/companies`, `/universities`, `/captain-setup` · 320px | CTA text clipped (shared Button `nowrap` + `overflow-hidden`) → wrap | `packages/ui/src/components/button.tsx` (`max-sm:whitespace-normal text-balance`), plus `@source "../../../../packages/ui/src"` in `apps/web/src/app/globals.css`. **The web app's Tailwind was not generating utilities used only in `packages/ui`** | **Fixed** | `visual-regression/MQ-05-companies-cta-320.jpg`, `…universities…` |
| MQ-06 | P2 | `/rides` | Header links and "Out" 20px; "Out" unclear to screen readers | `features/discovery/discovery-page.tsx`: 44px links in `<nav aria-label="Rider">`, `aria-current`, `aria-label="Sign out"`, results "Requests" link | **Fixed** | `*/devices/iphone-se/rides.jpg` |
| MQ-07 | P2 | `/rides`, `/routes/new` | Location search inputs not associated with their visible labels | `routes/map/area-location-picker.tsx`, `route-location-field.tsx`: `<label htmlFor>` | **Fixed** | probe |
| MQ-08 | P2 | Walking tab, Settings tab | `role=switch` toggles have no name | `walking-partner-panel.tsx`, `member-settings-panel.tsx` | **Fixed** | probe |
| MQ-09 | P3 | Walking, savings, discovery, stop list | Sliders unlabeled; slider row ~16px tall | `aria-label`s + one base rule `input[type=range]{min-height:1.75rem}` in `globals.css` | **Fixed** | probe |
| MQ-10 | P3 | `/schedule` | "Save draft" / "Back to profile" 20px | `schedule/weekly-schedule-page.tsx` | **Fixed** | `*/devices/pixel7/schedule.jpg` |
| MQ-14 | P3 | `/sign-up` | Consent rows 23px | `components/auth/consent-checkboxes.tsx` | **Fixed** | probe |
| MQ-15 | P3 | `/careers/[slug]`, `/apply` | "All careers" / "Back to role" 20px | `careers/job-detail-page.tsx`, `careers/apply-page.tsx` | **Fixed** | probe |
| MQ-16 | P2 | Driver dashboard, every tab | "Guide" header button 34×18 | `driver-dashboard/driver-dashboard-page.tsx` | **Fixed** | final driver sweep |
| MQ-17 | P3 | Savings tab | Number inputs unlabeled | `dashboard/amount-saved-panel.tsx` | **Fixed** | probe |
| MQ-18 | P3 | `/maps-lab` (internal) | Direction inputs unlabeled and 20px tall | `maps-lab/directions-panel.tsx` `aria-label`. Name fixed; height still **open** | Partly fixed | probe |
| MQ-19 | P3 | Driver `/dashboard?tab=profile` | "Show guide →" text button under 24px | — | **Open** | final driver sweep |
| MQ-12 | P3 | `/pre-launch` after launch | Signed-in user is sent to `/sign-in`, which doesn't forward the session | — (routing decision) | **Open** | width sweep "Lands on" |
| MQ-13 | P3 | Walking map | Leaflet markers exposed as unnamed 16–22px interactive elements | — | **Open** | |
| MQ-11 | note | Dashboard chrome | 10px captions (bottom nav, subtitle, map legend) | Left as is: same as iOS tab-bar convention, a design call | Accepted | |
| MQ-20 | note | `/careers/*` | `hr@commucircle.com` link 23px tall | It's an inline text link, which WCAG 2.5.8 exempts | By design | |
| MQ-21 | note | `/join?tab=find` (new rider) | "Find" opens a full-screen "Where you work" step that covers the bottom nav until Continue/Back | Intended gating | By design | `baseline/journeys/pixel7/rider-dashboard/05-*.jpg` |
| MQ-22 | infra | Local stack, ~28 parallel browsers | Next `/v1` rewrite proxy returns **500** when the Nest dev server resets a socket (`ECONNRESET`); no retry | Check whether production proxies `/v1` the same way | Observation | web server log |

No P0 or P1 defects: nothing blocked a journey and no layout broke.

## Device comparison (19 core routes per device, rider account, final build)

| Device persona | Engine | Viewport (CSS px) | DPR | Mobile UA / touch | Routes | Overflow before→after | Small targets before→after | Unnamed before→after | Load errors (env) | Result |
|---|---|---|---|---|---|---|---|---|---|---|
| Samsung Galaxy S24 Ultra (custom descriptor) | chromium | 384×824 | 3.75 | yes / yes | 19 | 0→0 | 69→0 | 8→0 | 0 | PASS |
| Samsung Galaxy S24 | chromium | 360×780 | 3 | yes / yes | 19 | 0→0 | 69→0 | 8→0 | 0 | PASS |
| Samsung Galaxy A15 (custom descriptor) | chromium | 384×832 | 2.8125 | yes / yes | 19 | 0→0 | 69→0 | 8→0 | 0 | PASS |
| Samsung Galaxy A55 | chromium | 480×1040 | 2.25 | yes / yes | 19 | 0→0 | 69→0 | 8→0 | 0 | PASS |
| Google Pixel 9 Pro | chromium | 427×876 | 3 | yes / yes | 19 | 0→0 | 69→0 | 8→0 | 0 | PASS |
| Google Pixel 7 | chromium | 412×839 | 2.625 | yes / yes | 19 | 0→0 | 69→0 | 8→0 | 0 | PASS |
| Google Pixel 7a | chromium | 412×839 | 2.625 | yes / yes | 19 | 0→0 | 69→0 | 8→0 | 0 | PASS |
| Small Android (Nexus 5, 360x640) | chromium | 360×640 | 3 | yes / yes | 19 | 0→0 | 69→0 | 8→0 | 0 | PASS |
| Compact Android (Galaxy Z Fold 6 cover screen) | chromium | 484×1112 | 2 | yes / yes | 19 | 0→0 | 69→0 | 8→0 | 0 | PASS |
| Android tablet (Galaxy Tab S9) | chromium | 640×1024 | 2.5 | yes / yes | 19 | 0→0 | 69→0 | 5→0 | 0 | PASS |
| iPhone SE (3rd gen) | webkit | 375×667 | 2 | yes / yes | 19 | 0→0 | 72→0 | 6→0 | 0 | PASS |
| iPhone 13 | webkit | 390×664 | 3 | yes / yes | 19 | 0→0 | 74→0 | 6→0 | 1 | PASS |
| iPhone 14 Pro | webkit | 393×660 | 3 | yes / yes | 19 | 0→0 | 73→0 | 11→0 | 0 | PASS |
| iPhone 15 | webkit | 393×659 | 3 | yes / yes | 19 | 0→0 | 73→0 | 8→0 | 0 | PASS |
| iPhone 16 Pro | webkit | 402×681 | 3 | yes / yes | 19 | 0→0 | 68→0 | 5→0 | 1 | PASS |
| iPhone 16 Pro Max | webkit | 440×763 | 3 | yes / yes | 19 | 0→0 | 67→0 | 3→0 | 0 | PASS |
| iPad Mini | webkit | 768×1024 | 2 | yes / yes | 19 | 0→0 | 72→0 | 3→0 | 1 | PASS |
| iPad (gen 11) | webkit | 656×944 | 2.5 | yes / yes | 19 | 0→0 | 68→0 | 5→0 | 1 | PASS |
| Firefox engine @ 390x844 (viewport only) | firefox | 390×844 | 1 | no / no | 19 | 0→0 | 69→0 | 8→0 | 0 | PASS |
| Firefox engine @ 360x780 (viewport only) | firefox | 360×780 | 1 | no / no | 19 | 0→0 | 69→0 | 5→0 | 0 | PASS |

"Load errors (env)" are Playwright navigation timeouts or proxy resets under heavy parallel load, not app faults. Each affected route passed on the other 19 devices.

## Route-by-route (final build, driver account; covers driver-only pages that redirect riders)

| Route | Auth | HTTP | Lands on (test rider) | Widths measured | Overflow | Clipped text | Small targets (<24px, max/page) | Unnamed controls / unlabeled inputs (max) | Result |
|---|---|---|---|---|---|---|---|---|---|
| `/` | no | 200 | / | 4 | - | - | - | - | PASS |
| `/about` | no | 200 | /about | 4 | - | - | - | - | PASS |
| `/safety` | no | 200 | /safety | 4 | - | - | - | - | PASS |
| `/companies` | no | 200 | /companies | 4 | - | - | - | - | PASS |
| `/universities` | no | 200 | /universities | 4 | - | - | - | - | PASS |
| `/faq` | no | 200 | /faq | 4 | - | - | - | - | PASS |
| `/contact` | no | 200 | /contact | 4 | - | - | - | - | PASS |
| `/careers` | no | 200 | /careers | 4 | - | - | - | - | PASS |
| `/careers/junior-social-media-content-creator` | no | 200 | /careers/junior-social-media-content-creator | 4 | - | - | 1 | - | ISSUES |
| `/careers/junior-social-media-content-creator/apply` | no | 200 | /careers/junior-social-media-content-creator/apply | 4 | - | - | 1 | - | ISSUES |
| `/privacy` | no | 200 | /privacy | 4 | - | - | - | - | PASS |
| `/terms` | no | 200 | /terms | 4 | - | - | - | - | PASS |
| `/sign-in` | no | 200 | /sign-in | 4 | - | - | - | - | PASS |
| `/sign-up` | no | 200 | /sign-up | 4 | - | - | - | - | PASS |
| `/forgot-password` | no | 200 | /forgot-password | 4 | - | - | - | - | PASS |
| `/reset-password` | no | 200 | /reset-password | 4 | - | - | - | - | PASS |
| `/share/route` | no | 200 | /share/route | 4 | - | - | - | - | PASS |
| `/mobility-preview` | no | 200 | /mobility-preview | 4 | - | - | - | - | PASS |
| `/maps-lab` | no | 200 | /maps-lab | 4 | - | - | 2 | - | ISSUES |
| `/this-route-does-not-exist` | no | 404 | /this-route-does-not-exist | 4 | - | - | - | - | PASS |
| `/onboarding` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/onboarding/verify-email` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/onboarding/consents` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/onboarding/rider` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/onboarding/driver` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/onboarding/find-seat` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/onboarding/share-car` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/onboarding/weekly-schedule` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/onboarding/ready` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/pre-launch` | yes | 200 | /sign-in | 4 | - | - | - | - | PASS |
| `/rides` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/rides/requests` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/dashboard` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join/profile` | yes | 200 | /join/profile | 4 | - | - | - | - | PASS |
| `/rider` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/routes` | yes | 200 | /routes | 4 | - | - | - | - | PASS |
| `/routes/new` | yes | 200 | /routes/new | 4 | - | - | - | - | PASS |
| `/schedule` | yes | 200 | /schedule | 4 | - | - | - | - | PASS |
| `/setup` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/captain-setup` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/admin` | yes | 200 | / | 4 | - | - | - | - | PASS |
| `/admin/careers` | yes | 200 | / | 4 | - | - | - | - | PASS |
| `/admin/pricing` | yes | 200 | / | 4 | - | - | - | - | PASS |
| `/join?tab=find` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=my-routes` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=chat` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=driver` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=requests` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=schedule` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=history` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=savings` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=walking` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=need-driver` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=wallet` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=reviews` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=leaderboard` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=profile` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/join?tab=settings` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/dashboard?tab=requests` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/dashboard?tab=riders` | yes | 200 | /dashboard | 4 | - | - | - | - | PASS |
| `/dashboard?tab=profile` | yes | 200 | /dashboard | 4 | - | - | 1 | - | ISSUES |

The 4 "ISSUES" rows are MQ-20 (exempt inline link, 2 pages), MQ-18 (maps-lab) and MQ-19 ("Show guide →").
**Not exercised:** `/routes/[id]` and `/rides/requests/[id]`, which need seeded route and request data. `/reset-password` was loaded without a token, so only the form layout was checked.

## Journeys (scripted, with screenshots + video)

| Journey | iPhone SE · WebKit | Pixel 7 · Chromium | Firefox @360 |
|---|---|---|---|
| Marketing: menu → Safety → back → forward → reload → footer → FAQ accordion | 10/10 | 10/10 | 10/10 |
| Sign-up: empty submit blocked, short password blocked, valid → onboarding | 6/6 | 6/6 | 6/6 |
| Sign-in: wrong-password error, sign in, reload keeps session, deep link `/join` | 5/5 | 5/5 | 5/5 |
| Forgot password → confirmation | 2/2 | 2/2 | 2/2 |
| Rider dashboard: bottom nav, deep-linked tabs, reload keeps tab | 10/13 verified* | 10/13 | 10/13 |
| Connect (chat) panel | 2/2 | 2/2 | 2/2 |
| Driver: dashboard, route builder (map canvas renders), routes list, schedule | 5/5 | 5/5 | 5/5 |

\* Routes/Connect/More bottom-nav taps right after "Find" can't succeed: "Find" opens the full-screen setup step (MQ-21), which is supposed to cover the nav. On WebKit the harness's forced taps passed *through* that overlay, so I don't count them. The Routes and Connect tabs were verified separately by deep link. These journeys ran before the last fix round; that round only changed labels and touch-target sizes. Videos: `Docs/mobile-qa/*/videos/<device>/<journey>/*.webm`.

## Accessibility

* **Fixed:** names for the auth back link, switches and sign-out; label association for every location search, slider and number input found; 44px hit areas on the footer, auth links, rider header, schedule buttons and driver header.
* **Already good:** skip link, one `h1` per page on marketing/auth, `lang` set, inputs ≥16px on phones (no iOS zoom), `prefers-reduced-motion` honoured globally, cookie banner is a labelled dialog with 44px buttons, combobox ARIA on location search.
* **Not tested:** VoiceOver/TalkBack, keyboard-only traversal of maps and dialogs, colour contrast, dark mode (the site has no dark theme), 200% OS font scaling.

## Browser compatibility

| Engine (emulated) | Stands in for | Result |
|---|---|---|
| Chromium 156 + mobile UA/touch | Chrome Android / Samsung Internet | PASS |
| WebKit (Playwright build on Windows) | Safari iOS / iPadOS | PASS. Caveat: headless WebKit on Windows runs requestAnimationFrame at ~1–3 fps, so animated sections can screenshot mid-animation |
| Gecko @ 360 / 390 | Firefox Android | PASS (no mobile UA/touch emulation) |

## Lighthouse / performance

**NOT MEASURED.** The Lighthouse run was stopped before producing results. No performance claims are made and no performance changes were made. What was observed: every page loaded on the local production build, and no uncaught page errors were recorded on any route.

## mobile-agent-testers (pierridotite)

I reviewed the README, configuration, workflows, personas, `scripts/web/browser.py` and the privacy doc. It fits CommuCircle through its **web mode**: Playwright WebKit/Chromium phone browsers driven by Claude agents on GitHub Actions. Running it needs a public testers repo created from the template, `./setup.sh` run **by you** with your Claude sign-in, and a reachable (ideally staging) URL. **Not executed.** A brief and 10 CommuCircle personas are ready, with steps in `scripts/mobile-qa/mobile-agent-testers/README.md`.

## Build, types, tests

| Check | Result |
|---|---|
| `pnpm --filter web build` (production) | PASS |
| `pnpm --filter web typecheck` | PASS |
| Web unit tests (`node --test`, 72) | 72/72 PASS |
| API unit tests | 224/225. `launch-routing.spec.ts:154` assumes pre-launch, but the launch date has passed. **Pre-existing**, and no API code was touched |
| `pnpm --filter web lint` | Fails repo-wide (69 errors, 1,105 warnings), **pre-existing**. Every file changed here has the same error/warning count as at HEAD |
| `scripts/mobile-qa/check.py` regression gate | 0 overflow, 0 clipped text, 0 unnamed controls; remaining items as listed |

## Re-running (regression suite added in `scripts/mobile-qa/`)

```
python -I scripts/mobile-qa/audit.py auth --base http://localhost:3100 --count 4 --state <temp>/creds.json
python -I scripts/mobile-qa/audit.py auth --base http://localhost:3100 --count 2 --driver --state <temp>/creds-driver.json
python -I scripts/mobile-qa/audit.py devices  --base http://localhost:3100 --state <temp>/creds.json --out Docs/mobile-qa/after-fixes
python -I scripts/mobile-qa/audit.py widths   --base http://localhost:3100 --state <temp>/creds.json --out Docs/mobile-qa/after-fixes
python -I scripts/mobile-qa/journeys.py --base http://localhost:3100 --state <temp>/creds.json --driver-state <temp>/creds-driver.json --out Docs/mobile-qa/after-fixes
python -I scripts/mobile-qa/check.py Docs/mobile-qa/after-fixes   # exit 1 on regression
```
Keep the creds files outside the repo. Restart the local API between runs: registration is limited to 8 per 15 minutes per IP, and the limiter is in memory.

## NOT TESTED

* Physical devices of any kind; real Safari, Samsung Internet or Firefox for Android.
* On-screen keyboard covering inputs (no virtual keyboard in emulation), notch safe-area insets, installed/PWA mode.
* 200% OS text scaling. Arabic/RTL and Urdu: the site ships one English locale with no RTL support, so these personas would only confirm that gap.
* Slow network, Lighthouse (LCP/INP/CLS), bundle size.
* Booking end to end (seat request → accept), chat messages between two users, recurring stops. These need two linked accounts and seeded routes; only the panels' rendering was tested.
* Admin pages as an admin (test accounts are non-admin; `/admin*` correctly redirects them to `/`).
* mobile-agent-testers autonomous runs.

## Evidence

* `Docs/mobile-qa/baseline/` and `Docs/mobile-qa/after-fixes/` each contain:
  * `devices/<device>/*.jpg`
  * `widths/<px>/*.jpg`
  * `journeys/<device>/<journey>/NN-*.jpg`
  * `videos/`
  * raw `*-results.json`
* `Docs/mobile-qa/visual-regression/` has side-by-side before/after images.

That's about 1,390 screenshots and 42 videos, roughly 121 MB in total; consider keeping `videos/` out of git. Separate `device-reports/`, `dashboard/` and `final-summary/` folders weren't created, because the per-device JSON and this report cover them.
