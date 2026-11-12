# CommuCircle — End-to-End Product Summary

> **CommuCircle** is a Pakistan-focused daily commute seat-sharing platform. One account, one profile — users look for a seat (**Circler**) or share empty seats on their route (**Captain**).
>
> **Launch:** **14 September 2026, 00:00 Asia/Karachi (PKT)**. Until then, normal users stay in **pre-launch** (signup, onboarding, schedule). Matching, routes, chat, and trips unlock on launch day. Admins may enable **post-launch preview** for testing before calendar launch.

---

## 1. Product in one line

People who already travel the same corridor eve                                                                                                                                                                                                                                                                                                                                                                                                          ry day share spare seats with others going the same way — matched by structured route data (start/end, stops, schedule, commute days), with chat and simple payment (Cash / EasyPaisa / JazzCash).

---

## 2. Roles (UI naming)

| Internal (`hasVehicle`) | UI name | Meaning |
|-------------------------|---------|---------|
| `false` | **Circler** | Needs a seat on someone’s commute |
| `true` | **Captain** | Has a car and publishes a daily route |

- **One profile** for everyone — no separate “driver app” vs “rider app”.
- After onboarding, everyone starts as **Circler** (`hasVehicle: false`). Register a car later → **Captain**.
- Code/API may use `driver` / `rider`; **users never see those labels**.
- **Captain downgrade is blocked** — existing Captains cannot be reset to Circler via PATCH/onboarding.

---

## 3. High-level journey

```
Visitor → Marketing (/)
       → Pre-launch CTA → Sign in / Sign up (consents on sign-up)
       → 4-step onboarding (/onboarding)
       → Weekly schedule (if still incomplete)
       → /pre-launch (welcome + countdown)   ← until 14 Sep 2026 PKT
       → Launch day (automatic at midnight PKT)
            ├─ Captain → /dashboard + /routes (route builder)
            └─ Circler → /join + /rides (discovery)
```

---

## 4. Route Builder UX (target design)

Reference prototype: **`commucircle-route-builder-final.html`** — professional corridor editor for Captains.

### 4.1 What the prototype does

| Feature | Behavior |
|---------|----------|
| **Layout** | Full-screen map (Leaflet) + floating left panel |
| **START / DESTINATION** | Text field + 📍 map-pick button |
| **Stops** | Dynamic list between start and end; **+ Add Stop** |
| **Address search** | Type in field → dropdown suggestions (debounced geocoder) |
| **Map pick** | Click 📍 → banner “Click map to select” → pin → confirm dialog with reverse-geocoded address → **Use This Location** |
| **Reorder stops** | Drag ⋮⋮ handle to reorder; route recalculates |
| **Route line** | OSRM driving geometry drawn on map; fit bounds |
| **Summary** | Distance (km) + approximate duration |

Prototype geocoder: Nominatim (Pakistan, min 3 chars, 500 ms debounce). Production uses catalog + optional OSRM/Google.

### 4.2 Target product behavior (what users should experience)

1. **One–two letters typed** → dropdown opens with matching **full addresses** (area + city + province).
2. **Focus empty field** → show popular/nearby areas for selected city (no typing needed).
3. **Select suggestion** → lat/lng stored; map markers + route polyline update.
4. **📍 on map** → same confirm flow as prototype (pin + reverse label).
5. **Stops** → same search UX per stop; drag to reorder; remove × .
6. **Save** → `DailyRoute` + `RouteStop[]` + encoded polyline persisted (no rewrite of legacy routes).

### 4.3 Current app implementation (shipped)

| Prototype | CommuCircle app |
|-----------|-----------------|
| START / DEST inputs | `RouteBuilderPanel` + `RouteLocationField` on `/routes/new` |
| Stop list + reorder | Drag ⋮⋮ handle between start and destination |
| Map + polyline | `LeafletRouteMap` + `useOsrmRoute` |
| Address dropdown | **Catalog (1 letter)** + **OpenStreetMap/Nominatim (2+ letters)** merged in dropdown |
| Map click pick | 📍 per field → confirm dialog with reverse geocode |
| Corridor auto-stops | `suggestCorridorStops()` fills stop list when start + end set |

**Key files:**

- `apps/web/src/features/routes/route-planner-page.tsx` — Captain route editor
- `apps/web/src/features/routes/map/route-builder-panel.tsx` — START → stops → DESTINATION flow
- `apps/web/src/features/routes/map/route-location-field.tsx` — premium typeahead + map pick button
- `apps/web/src/features/location/location-utils.ts` — catalog + `/v1/geo/places/search` + reverse
- `services/api/src/geo/geo.controller.ts` — Nominatim search + reverse (rate-limited)

---

## 5. Pre-launch & launch module

| Item | Value |
|------|--------|
| **Launch date** | `2026-09-14` |
| **Timezone** | `Asia/Karachi` (`T00:00:00+05:00`) |
| **Source of truth** | `packages/domain/src/launch.ts` |
| **Public API** | `GET /v1/launch` (calendar only; no admin preview) |
| **Per-user launch** | `me.launch` from `GET /v1/me` |

### 5.1 Launch guard behavior

| User / time | Product APIs | WebSocket channels |
|-------------|--------------|-------------------|
| Normal user, before 14 Sep | **403 PRE_LAUNCH** on discovery, routes, chat, trips, dashboards | Connect OK; only `user:{self}`; product channels blocked |
| Admin + `COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED=true` | Post-launch preview for that admin only | Same preview rules |
| Any user, from 14 Sep 00:00 PKT | Unlocked | conversation / booking / trip with channel auth |
| `COMMUCIRCLE_LAUNCH_MODE=force_pre_launch` | Everyone held pre-launch | Product channels blocked |

**Allowed before launch:** marketing, auth, onboarding, weekly schedule, `/pre-launch`, notifications, blocks.

**Blocked before launch:** `/routes`, `/dashboard`, `/rides`, chat, trips, live tracking.

Env: see `deploy/.env.production.example`.

---

## 6. Authentication & onboarding

### 6.1 Sign up / Sign in

- Email + password or Google OAuth; JWT + refresh cookies.
- Sign-up requires Terms + Privacy → `terms:v1`, `privacy:v1`.
- API: `/v1/auth/*`.

### 6.2 `nextStep` routing (after login)

1. No `setupCompletedAt` → `product_onboarding`
2. Consents incomplete → `accept_consents`
3. Schedule incomplete → `weekly_schedule`
4. Else → `none` → `/pre-launch` or role dashboards after launch

Phone/email verification: **optional** — not blocking `nextStep`.

### 6.3 Onboarding (4 steps)

`identity` → `location` (home, destination, stops, days, times) → `preferences` → `confirm`

- Finish sets `hasVehicle: false` (Circler default).
- **Legacy schedule grandfathering:** users who completed before nested `weeklySchedule` still pass schedule gate if top-level `days` + `leaveAfter` exist.

### 6.4 Safety rules (existing users)

| Rule | Implementation |
|------|----------------|
| Circler stays Circler / Captain stays Captain | `shouldApplyHasVehiclePatch` |
| Approved Captain `reviewStatus` preserved | `resolveCaptainReviewUpdate` |
| Re-onboarding safe | `computeNextStep` never resets `setupCompletedAt` |
| Corridor promotion idempotent | fingerprint + dry-run default; execute off unless env flag |

---

## 7. Captain module (post-launch)

### 7.1 Dashboard — `/dashboard`

- Today’s route, trip start / pause / finish
- Pending seat requests → accept / reject
- Accepted riders, chat entry
- API: `/v1/me/driver/*` (**PreLaunchGuard**)

### 7.2 Route builder — `/routes`, `/routes/new`, `/routes/:id`

Captain publishes a **recurring daily corridor**:

1. **Start & destination** — typeahead dropdown + map pin (see §4)
2. **Corridor stops** — suggested + editable; pickup/dropoff; sequence; optional arrival times
3. **Schedule** — weekdays / weekends / custom days + leave window
4. **Seats available**, route kind (fixed / custom)
5. **Save** → polyline, distance, duration on `DailyRoute`

API: `GET/POST/PATCH /v1/me/daily-routes`.

**Corridor promotion (legacy profiles → structured routes):**

- Dry-run: `GET /v1/admin/corridor-promotion/dry-run`
- Execute: `POST .../execute` only if `CORRIDOR_PROMOTION_EXECUTE_ENABLED=true`
- Does **not** rewrite existing route rows on discovery search

### 7.3 Accept / reject seat requests

- Circler `POST /v1/me/ride-requests` → Captain sees on dashboard
- Accept → chat conversation created; phone may unlock
- States: `pending` → `accepted` | `rejected` (API: `declined`) | `cancelled`
- Duplicate active request blocked (pending or accepted per route)

---

## 8. Circler module (post-launch)

### 8.1 Dashboard — `/join`

- Commute corridor, **matched Captains** (structured scoring), open seat requests
- API: `/v1/me/rider/dashboard`

### 8.2 Discovery — `/rides`

1. From / to (same location UX as routes)
2. Search → scored Captain routes (coords + schedule + preferences; not text-only)
3. Payment method: Cash / EasyPaisa / JazzCash
4. Request seat

API: `/v1/me/discovery/search`, `/v1/me/ride-requests`.

### 8.3 Requests — `/rides/requests`, `/rides/requests/:id`

Status + chat when request is open (`pending` or `accepted`).

---

## 9. Matching engine (Phase 9)

Structured matching uses:

- Home/destination **coordinates** (profile pins, saved route, or search body)
- Route **stops**, **schedule days**, **time windows**
- Preferences (women-preferred, quiet, trust signals)
- Text overlap **only** when structured coords missing

Files: `services/api/src/discovery/matching-engine.ts`, `structured-corridor.ts`, `ride-request-policy.ts`.

---

## 10. Messaging (Phase 10)

- One `Conversation` per `RideRequest`
- Chat when status is `pending` or `accepted`; blocked users cannot message
- REST: `/v1/me/chat/*` — conversations, messages, read receipts
- Realtime: `message.created`, `chat.read` on Socket.IO `/realtime`
- Web: `chat-panel.tsx` + `use-realtime-subscription.ts` (socket with polling fallback)

---

## 11. Trips & live location (Phase 10)

- **CommuteTrip** states: `active` → `paused` ↔ `active` → `finished`
- One trip per Captain per route per service day (idempotent start)
- Audience: Captain + Circlers with **accepted** seat on that route
- API: `/v1/me/driver/trips/*`, `/v1/me/trips/:id/location`
- Realtime: `trip.started`, `trip.updated`, `trip.completed`, `location.updated`

---

## 12. Realtime & WebSocket (Phase 10)

- Namespace: `/realtime`; JWT session auth (same validator as HTTP)
- Subscribe: `{ channel, id }` → rooms `conversation:`, `booking:`, `trip:`, `user:`
- **Channel authorization** separate from HTTP — participant + open request + block checks
- Pre-launch: product channels return `PRE_LAUNCH`; `user:{self}` always allowed

Files: `realtime.gateway.ts`, `ws-channel-auth.ts`, `session-auth.ts`.

---

## 13. Payments

Not in-app gateway — users settle directly after the ride.

| Method | Flow |
|--------|------|
| Cash | Pay Captain at pickup |
| EasyPaisa / JazzCash | Wallet transfer using stored numbers |

Stored on `paymentPrefs` and `RideRequest`.

---

## 14. Schedule module

| Path | Purpose |
|------|---------|
| Onboarding **location** step | First weekly rhythm |
| `/onboarding/weekly-schedule` | Gate when `nextStep = weekly_schedule` |
| `/schedule` | Edit anytime (linked from pre-launch) |

API: `/v1/me/weekly-schedule` (allowed pre-launch).

---

## 15. Trust, safety & admin

| Piece | Detail |
|-------|--------|
| Captain review | `reviewStatus`: pending / approved / rejected |
| Setup | NIC, vehicle photos via `/setup`, `/captain-setup` |
| Blocks | `/v1/me/blocks` |
| Reviews | After finished trips |
| Admin (single panel) | https://admin.commucircle.com — users, areas, captain review, stats (`/admin` on main site redirects here) |

---

## 16. Module map

| Module | Paths | API | Pre-launch |
|--------|-------|-----|------------|
| Marketing | `/`, marketing pages | — | Open |
| Auth | `/sign-in`, `/sign-up` | `/v1/auth` | Open |
| Launch | `/pre-launch` | `/v1/launch`, `me.launch` | Open |
| Onboarding | `/onboarding` | `/v1/me/onboarding` | Open |
| Weekly schedule | `/schedule` | `/v1/me/weekly-schedule` | Open |
| Profile | `/join/profile` | `/v1/me` | Partial |
| **Route builder** | `/routes*` | `/v1/me/daily-routes` | Blocked |
| Captain dashboard | `/dashboard` | `/v1/me/driver` | Blocked |
| Circler dashboard | `/join` | `/v1/me/rider` | Blocked |
| Discovery | `/rides` | `/v1/me/discovery` | Blocked |
| Ride requests | `/rides/requests*` | `/v1/me/ride-requests` | Blocked |
| Chat | request UI | `/v1/me/chat` | Blocked |
| Trips / live | dashboard | `/v1/me/trips`, Socket.IO | Blocked |
| Notifications | in-app | `/v1/me/notifications` | Open |
| Admin | https://admin.commucircle.com | `/v1/admin` | Open |
| Maps Lab | `/maps-lab` | optional | Lab |

---

## 17. Data model (core)

```
Account ── Profile
              ├─ hasVehicle (Captain vs Circler)
              ├─ homeArea/workArea + optional homeLat/Lng, workLat/Lng
              ├─ commutePrefs (weeklySchedule, days, gender prefs)
              └─ reviewStatus, setupCompletedAt

DailyRoute (Captain) ── RouteStop[]
        └── RideRequest (Circler) ── Conversation ── ChatMessage[]
        └── CommuteTrip (service day run)

CommunityArea, RiderSavedRoute, FavoriteDriver, CommuteReview, AccountBlock
ConsentAcknowledgement (terms:v1, privacy:v1)
```

---

## 18. Tech stack

| Layer | Stack |
|-------|--------|
| Web | Next.js App Router, React, Tailwind, Framer Motion, Leaflet |
| API | NestJS, Prisma, PostgreSQL |
| Realtime | Socket.IO `/realtime` |
| Push | Firebase Cloud Messaging |
| Maps | Leaflet + OSRM (routes); Google optional |
| Deploy | Docker Compose, Caddy TLS |

Monorepo: `apps/web`, `apps/admin`, `services/api`, `packages/domain`, `packages/ui`, `deploy/`, `maps/`.

---

## 19. Production & launch readiness (Phase 11)

### 19.1 Migrations (18 total — all additive)

No `DROP TABLE` / `TRUNCATE` in migration history. Entrypoint runs **`prisma migrate deploy` only** — no seed, no wipe.

### 19.2 Production safety guards

| Script | Guard |
|--------|--------|
| `db:wipe-users` | Requires `DB_WIPE_CONFIRM=yes`; prod also `DB_WIPE_ALLOW_PRODUCTION=yes` |
| `prisma:seed` / ensure-admin | Prod requires strong `ADMIN_PASSWORD`; no password rotate unless `ADMIN_SEED_ROTATE=true` |
| `OTP_DEV_FIXED` | Blocked when `NODE_ENV=production` |
| Corridor execute | `CORRIDOR_PROMOTION_EXECUTE_ENABLED=false` by default |

### 19.3 URLs

| Service | URL |
|---------|-----|
| Website | https://commucircle.com |
| Admin | https://admin.commucircle.com |
| Health | https://commucircle.com/v1/health |
| Launch state | https://commucircle.com/v1/launch |

Deploy: `deploy/direct-deploy.ps1`, `deploy/docker-compose.prod.yml`, `deploy/README.md`.

### 19.4 Pre-launch checklist (operator)

1. DB backup (`pg_dump`) before deploy
2. `prisma migrate status` on production
3. Set env from `deploy/.env.production.example`
4. Seed admin **once** if needed (strong password)
5. Optional: `COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED=true` for admin QA
6. On **14 Sep 2026 00:00 PKT** — calendar launch; no redeploy required

### 19.5 Test suite

**157 automated tests** (API + domain + web unit specs): onboarding, Captain protection, corridor promotion, matching, ride requests, chat/trip/realtime auth, launch boundaries, production safety.

---

## 20. End-to-end flow diagram

```
┌─────────────┐     ┌──────────────┐     ┌─────────────────┐
│  Marketing  │────▶│  Sign up/in  │────▶│  4-step onboard │
│  Pre-launch │     │  + consents  │     │ + weekly sched  │
└─────────────┘     └──────────────┘     └────────┬────────┘
                                                   ▼
                                        ┌─────────────────────┐
                                        │ /pre-launch countdown │
                                        └──────────┬──────────┘
                                                   │ 14 Sep 2026 PKT
              ┌────────────────────────────────────┴────────────────────────┐
              │                                                               │
     ┌────────▼────────┐                                          ┌───────────▼──────────┐
     │     CAPTAIN       │                                          │       CIRCLER         │
     │  /routes (builder)│◀── structured match + RideRequest ───────│  /join + /rides       │
     │  typeahead stops  │         chat + trip + WS                  │  request seat         │
     │  /dashboard       │                                          │  /rides/requests      │
     └────────┬────────┘                                          └───────────────────────┘
              │
     ┌────────▼────────┐
     │ Cash / EP / JC  │  settle after ride · review · block
     └─────────────────┘
```

---

## 21. Implementation phases (completed)

| Phase | Scope | Status |
|-------|--------|--------|
| **7A** | Corridor promotion audit (read-only) | Done |
| **7** | Safe idempotent corridor → route promotion; admin dry-run | Done |
| **8** | Launch at 14 Sep 2026 PKT; per-admin preview | Done |
| **9** | Post-launch dashboards, structured discovery, ride request policy | Done |
| **10** | Chat, trip lifecycle, WebSocket auth + pre-launch WS guard | Done |
| **11** | Production safety, regression tests, deploy docs | Done |

---

## 22. File references (developers)

| Area | Path |
|------|------|
| Launch | `packages/domain/src/launch.ts` |
| PreLaunchGuard | `services/api/src/common/pre-launch.guard.ts` |
| Route builder UI | `apps/web/src/features/routes/route-planner-page.tsx` |
| Route builder panel | `apps/web/src/features/routes/map/route-builder-panel.tsx` |
| Location typeahead | `apps/web/src/features/routes/map/route-location-field.tsx` |
| Geo API | `services/api/src/geo/geo.controller.ts` |
| Pakistan catalog | `apps/web/src/features/onboarding/pakistan-geo.ts` |
| Matching | `services/api/src/discovery/matching-engine.ts` |
| Ride requests | `services/api/src/discovery/ride-request-policy.ts` |
| Chat | `services/api/src/chat/chat.service.ts` |
| Trips | `services/api/src/trips/trip-lifecycle-policy.ts` |
| WebSocket auth | `services/api/src/realtime/ws-channel-auth.ts` |
| Production safety | `services/api/src/common/production-safety.ts` |
| Corridor promotion | `services/api/src/daily-routes/corridor-promotion-core.ts` |
| Prisma schema | `services/api/prisma/schema.prisma` |
| Deploy | `deploy/README.md`, `deploy/.env.production.example` |
| Route builder prototype | `commucircle-route-builder-final.html` (reference UX) |

---

*Last updated: 7 September 2026 — route builder UX target, Phases 7–11, structured matching, chat/trips/realtime, production launch checklist, end-to-end module map.*
