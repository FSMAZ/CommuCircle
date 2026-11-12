# CommuCircle — Product Discovery (Phase 1)

**Scope**: What actually exists in this repository today, verified by reading code and schema — not the public website's marketing copy and not the "COMMUCIRCLE 2.0" brief's assumptions. Written before any new research or implementation so later phases start from ground truth.

**Status**: This is a live, already-substantial product (deployed to commucircle.com per recent commits: production Docker Compose stack, host nginx config), not a greenfield build. Treat every later phase's "build this" instruction as "extend/replace this existing thing," not "build from scratch."

---

## 1. Product identity (as the repo defines it today)

The repo carries its own constitution at `sp/constitution/` (13 files, versioned, with an explicit decision hierarchy: Safety & Trust > Human Clarity > Mobile-First Usability > Performance > Maintainability > Expansion). Key facts:

- **One-liner**: "CommuCircle is a human-first community platform where trusted people who share the same daily route safely discover each other and commute together." Trust is the product; community is the product; the ride is the outcome.
- **Explicit non-negotiables** (`13-non-negotiable-rules.md`): will **never** become Uber/Careem (stranger ride-hailing marketplace), never become "BlaBlaCar-for-everything" (long-distance trip board as core loop), never become a gig platform with surge-pricing theater.
- **Current role naming**: **Driver** and **Rider** — used consistently across the Prisma schema, every service module, every API route, and every UI component. There is currently zero use of "Captain"/"Circler" anywhere in the codebase (verified by repo-wide search).
- **Terminology decision (confirmed with product owner, not yet executed)**: the product will be renamed Driver → Captain, Rider → Circler across code, database schema (with a migration), API routes, and UI copy. This is scoped as a later, separate implementation phase — it touches a live schema and a deployed site, so it needs its own migration plan and is **not** done as part of this discovery pass.

The brief's "Captain/Circler, multi-stop, community-first, not-a-taxi-app" framing is actually well-aligned with the existing constitution's intent — the gap is almost entirely in *implementation depth* (see §3), not product philosophy.

---

## 2. Monorepo structure (verified)

```
apps/
  web/        Next.js 16 (App Router), TS, Tailwind v4, shadcn/ui, Framer Motion,
              TanStack Query, Zustand, RHF+Zod — the real product client, substantial.
  admin/      Next.js app — essentially a stub: layout.tsx, page.tsx, lib/api.ts,
              lib/media.ts only. No admin UI screens built yet.
  mobile/     package.json only. Not started.
services/
  api/        NestJS. Modules: auth, me, daily-routes, discovery, driver-dashboard,
              rider-dashboard, community, chat, devices, mail, admin, geo, prisma, common.
packages/
  ui/         Shared design system — has real content (components/lib/styles/theme/tokens).
  domain/     package.json only. No shared domain code yet.
  api-client/ , config/   not inspected in depth this pass.
```

Important: `apps/web/AGENTS.md` (loaded via `apps/web/CLAUDE.md`) warns that this repo uses **Next.js 16 with breaking changes vs. training-data knowledge** — read `node_modules/next/dist/docs/` before writing App Router code in `apps/web`.

Stack note for Phase 3 (map): the product currently uses the **Google Maps JavaScript API** (`apps/web/src/features/routes/map/google-maps-provider.tsx`, `google-maps.ts`), not Mapbox/MapLibre/OSM. Any map-technology evaluation is evaluating a *migration*, not a green-field choice — billing, API key, and every existing map component depend on Google today.

---

## 3. Feature-by-feature reality check against the 14-phase brief

| Brief phase | Status | Evidence |
|---|---|---|
| **Roles: Captain/Circler** | Not implemented — current naming is Driver/Rider everywhere | repo-wide search, schema, all services |
| **Multi-stop routes** | **Partially implemented.** `DailyRoute` has an ordered `RouteStop[]` (kind: pickup/dropoff, `sequence`, own lat/lng/radius/arrivalTime, `optional` flag). UI has a full corridor builder: `corridor-stops-picker.tsx`, `stop-list.tsx`, `schedule-editor.tsx`, `seats-control.tsx`, `route-fare-panel.tsx`. | `services/api/prisma/schema.prisma` `RouteStop` model; `apps/web/src/features/routes/map/*` |
| **Segment-based seat inventory** | **Not implemented — this is the real gap.** `DailyRoute.seatsAvailable` is a single flat integer for the whole route. Acceptance check is `acceptedCount >= req.route.seatsAvailable` (`driver-dashboard.service.ts:708`) — a whole-route count, not per-segment capacity. No model tracks how many seats are occupied on any given stop-to-stop segment. | grep across `services/api/src` for `seatsAvailable` |
| **Booking holds / expiry / concurrency-safe seat allocation** | **Not implemented.** Only one `$transaction` call exists in the whole booking path (`daily-routes.service.ts:314`, for route/stop creation, not seat acceptance). The seat-acceptance check above is a plain read-then-compare with no lock or transaction — concurrent accepts on the last seat are a real race condition today. `RideRequest.status` is a simple enum (pending/accepted/declined/cancelled) with no hold/expiry timestamp. | `daily-routes.service.ts`, `driver-dashboard.service.ts:708`, `RideRequestStatus` enum |
| **Smart route matching** | **Substantially implemented, but not "route overlap %" based.** `discovery/matching-engine.ts` (554 lines) scores candidate pickups by: walking distance (haversine), schedule-day overlap, community/"circle" match, trust score, gender preference (hard-fail), and produces human-readable reasons (`buildReasons`). It does **not** compute true path/route overlap percentage or detour-minutes the way the brief specifies (Phase 5's "92% route overlap", "+6 min detour" style metrics) — it's proximity+schedule+trust scoring against route anchors/stops, not polyline overlap analysis. | `services/api/src/discovery/matching-engine.ts`, `geo.ts` |
| **Recurring schedules** | **Implemented.** `RouteKind` (fixed/custom), `ScheduleMode` (weekdays/weekends/custom) + `scheduleDays: String[]`, plus `CommuteTrip` as "one real-world run of a recurring DailyRoute on a given service day" (active/paused/finished). | `schema.prisma` `DailyRoute`, `CommuteTrip` |
| **Shared-expense / segment fare pricing** | **Partially implemented, client-side only.** `apps/web/src/lib/commute-pricing` computes a deterministic fare table: full-corridor fare, per-stop "stop → destination" fare, and per-segment fare, from a fixed PKR/km rate derived from a configurable petrol price (`route-fare-panel.tsx`). This is a **display estimate** — no evidence it's persisted, charged, or enforced server-side; no backend fare/pricing model found in the Nest API. | `apps/web/src/features/routes/map/route-fare-panel.tsx`, `lib/commute-pricing` |
| **Live GPS tracking** | **Not implemented.** No location-tracking model, no location-broadcast channel. The only WebSocket gateway in the API is `chat/chat.gateway.ts` (socket.io, for chat messages only). | repo-wide search for GPS/live-location/socket usage |
| **Community & trust features** | **Partially implemented.** `CommunityArea` (auto-discovered area catalog with use-count), `CommuteReview` (post-ride 1–5 star rating, one per rider/driver pair per ride request), `FavoriteDriver`, `Conversation`/`ChatMessage` (real-time chat per accepted ride request), `Profile.reportedAt/reportNote` (basic reporting flag), `Profile.reviewStatus` (admin verification workflow: not_required/pending/approved/rejected) with NIC field. **Missing**: formal workplace/university community groups/membership, emergency SOS, emergency contacts, live trip sharing. | `schema.prisma` (`CommunityArea`, `CommuteReview`, `Profile`, `Conversation`) |
| **Admin dashboard** | **Backend partially there, UI not built.** `services/api/src/admin/admin.service.ts` exists (160+ lines, surfaces route/seat data) but `apps/admin` is a near-empty shell (layout + one page + two lib files). None of the brief's admin screens (member mgmt, verification queue, reports, pricing config, matching analytics) exist as UI yet. | `apps/admin/src/**`, `services/api/src/admin/*` |
| **Mobile app** | **Not started.** `apps/mobile` contains only `package.json`. | `apps/mobile/` |
| **Map UX (numbered stops, route highlighting, live Captain location, drag-reorder, etc.)** | **Partially implemented** for static route building (`corridor-stops-picker.tsx`, `stop-list.tsx`, `route-map.tsx`, `map-controls.tsx`, `place-search.tsx` all exist). **Not implemented**: live-location-on-map, other riders' pickup points shown together, drag-and-drop reordering (stop list exists but reorder-by-drag not confirmed present). | `apps/web/src/features/routes/map/*` |

---

## 4. Risks / things to flag before any implementation phase

1. **Seat-acceptance race condition** (above) is a pre-existing production bug, independent of this brief — worth a fix regardless of the carpooling-engine rewrite, since concurrent last-seat acceptance can currently over-book a route.
2. **Captain/Circler rename is a live-schema migration**, not a find-and-replace: `Account.rideRequestsAsRider/AsDriver`, `FavoriteDriver`, `RideRequestsAsDriver`, every `@map(...)` table/column name, every DTO, every UI string, and the public marketing pages (`features/marketing/*`) all carry Driver/Rider today. This needs its own plan + migration before any renaming code is written.
3. **Map vendor lock-in**: evaluating Mapbox/MapLibre/OSM (Phase 3) is a real migration decision against a working Google Maps integration with its own billing — not a blank-slate pick.
4. **Fare "engine" is currently a client-side formula**, not an auditable, server-enforced pricing system — Phase 7's "configurable and auditable" requirement is a real backend gap, not just an enhancement.
5. **Next.js 16 breaking-API warning** in `apps/web/AGENTS.md` applies to all future `apps/web` work.

---

## 5. What this means for the brief's remaining phases

- Phase 2 (competitor research) and Phase 3 (map tech evaluation) can proceed as research-only, text-based work (per product-owner decision: no Chrome remote debugging dependency).
- Phases 4–10 (segment seat inventory, matching refinement, pricing engine, live tracking, community/trust, dashboards) are **not** green-field — each has to be scoped as "replace/extend the existing partial implementation" with explicit migration plans for the live database, not as new systems built from nothing.
- The Captain/Circler rename (confirmed direction) should land as its own planned phase with a dedicated migration, separate from any functional changes, so renames and behavior changes aren't shipped in the same risky change.

**Per product-owner decision, work is paused here for review before any further research, planning, or implementation.**
