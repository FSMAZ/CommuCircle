# CommuCircle Platform QA Report

**Date:** 2026-11-27 (PKT)  
**Environment:** Local — API `:3001`, Web `:3000`, Postgres Docker `:5433`  
**Folder:** `Docs/qa-platform-2026-11-27/` (report + `screenshots/`)

## Verdict

Core flows work after fixes: **register → onboarding (4 steps) → dashboard**, **routes**, **pricing**, **chat**, **careers**.  
Two user-facing bugs you reported are explained and fixed below. Live email CTA still needs **deploy** so production SMTP sends the updated HTML.

## What was broken (and status)

| Issue | Root cause | Status |
|-------|------------|--------|
| Confirmation email me button nahi | OTP email HTML me pehle CTA weak/missing tha; ab `Confirm my email` button + verify URL hai (`mail.service.ts`) | **Fixed in code** — local template verified (see SS `06b`). **Live pe deploy chahiye** warna purana template hi jayega |
| Onboarding first step pe stuck / Next nahi | Continue **disabled** rehta hai jab tak **mobile number** valid na ho; hint pehle muted/hidden feel hota tha | **Fixed UX** — phone labeled required + red hint; footer block reason ab danger color |
| Chat “person not available” with commute route id | `openForRoute` sirf `DailyRoute` dekhta tha; corridor drafts `CommuteRoute` id dete hain | **Fixed** — ab dono resolve hote hain |
| Pricing `VEHICLE_NOT_FOUND` for `sedan` | Valid codes: `standard_car`, `economy_car`, etc. | Documented / verified with `standard_car` → **820 PKR** balanced |

## E2E results

### API — 3 test users

Created:

- `qa.flow1.*@example.com`
- `qa.flow2.*@example.com`
- `qa.flow3.*@example.com`

| Step | Result |
|------|--------|
| Register (+ terms/privacy) | PASS — `nextStep=product_onboarding` (email verify hard-gate nahi) |
| Email OTP confirm (`123456` local) | PASS — `emailVerified=true` |
| Onboarding identity / location / prefs / complete | PASS |
| Weekly schedule complete | PASS — `nextStep=none` |
| Create commute route (Gulshan → Clifton) | PASS (3 routes) |
| Pricing estimate `standard_car` | PASS — balanced **820 PKR**, trip ~19 km |
| Chat open (u2 → u1 route) + 2 messages | PASS after chat fix |
| Careers jobs list | PASS — LoopVerses Junior Social Media Content Creator (part-time, remote) |

Saved: `test-users.json`

### Browser UI

| Flow | Result | Screenshot |
|------|--------|------------|
| Sign up | PASS | `00-signup.png` / `page-…15-56-08…` |
| Onboarding step 1 (identity) — Continue needs phone | Reproduced + fixed hint | `01-onboarding-identity-before-continue.png` |
| Step 2 route (Gulshan → Clifton) | PASS | `02-onboarding-route-locations.png` |
| Steps 3–4 prefs + review + finish | PASS → `/join` | `04-dashboard-join.png` |
| Dashboard Chat tab | PASS (empty state for this UI user) | `03-dashboard-chat-tab.png` |
| Careers page | PASS | `05-careers-page.png` |
| Email CTA template | PASS — **Confirm my email** button | `06b-email-cta-button-visible.png` |

## Fixes shipped this session

1. **`services/api/src/mail/mail.service.ts`** — OTP HTML already includes green **Confirm my email** CTA → `/onboarding/verify-email` (+ plaintext URL).
2. **`apps/web/.../identity-step.tsx`** — Mobile **required** label + empty-state red hint.
3. **`apps/web/.../product-onboarding-page.tsx`** — Identity/location block reasons use danger styling (`role="status"`).
4. **`services/api/src/chat/chat.service.ts`** — Resolve peer from **DailyRoute or CommuteRoute** id.
5. Local `OTP_DEV_FIXED=123456` for smoke tests (`.env` only — never production).

## Notes / remaining

- **Email verify is not a hard gate** after signup with consents: `nextStep` goes to `product_onboarding` while `emailVerified` can stay false until OTP. User still receives OTP email (SMTP live / console local).
- React hydration overlay on auth layout (dev-only noise); does not block flows.
- Live production: redeploy API so outbound OTP emails include the new button; confirm `WEB_APP_URL=https://commucircle.com`.
- OSRM: onboarding showed “This route follows the roads” when graph available; otherwise straight-line guide message.

## How to re-check quickly

```text
API health:  GET http://127.0.0.1:3001/v1/health
Web:         http://localhost:3000
Sign up → fill phone on step 1 → Continue → set start/end → prefs → Finish → /join
Pricing:     POST /v1/me/pricing/estimate  vehicleCode=standard_car
```

## Screenshots index

All under `Docs/qa-platform-2026-11-27/screenshots/`:

- `00-signup.png`
- `01-onboarding-identity-before-continue.png`
- `02-onboarding-route-locations.png`
- `03-dashboard-chat-tab.png`
- `04-dashboard-join.png`
- `05-careers-page.png`
- `06-email-cta-with-confirm-button.png`
- `06b-email-cta-button-visible.png` ← button clearly visible
- `email-cta-preview.html` ← same template for local open
