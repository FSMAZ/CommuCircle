# CommuCircle — Map Implementation Plan (M1–M8)

**Status**: Plan only. **Awaiting explicit approval before M1.**

Global constraints, applying to every milestone:

- Keep Driver/Rider naming.
- No seat-inventory, booking or pricing changes.
- `apps/web/AGENTS.md`: Next.js 16 has breaking changes vs common knowledge. Read `node_modules/next/dist/docs/` before App Router edits.
- Each milestone ships behind a flag and can be reverted on its own.
- Dependency versions are pinned exactly at install time and are not chosen in this document.

**Feature flag** (new public env, read in `apps/web/src/lib/env.ts`):
`NEXT_PUBLIC_MAP_PROVIDER = "google" | "maplibre"` (default `"google"` until M2 is accepted).

---

## M1 — Provider abstraction (no behaviour change)

**Goal**: every map screen talks to an internal interface, so Google can be swapped without touching pages. Safe removals happen first.

| Area | Detail |
|---|---|
| Modify | `features/routes/map/route-map.tsx`, `map-controls.tsx`, `google-maps-provider.tsx`, `features/discovery/discovery-map.tsx`, `discovery-page.tsx`, `features/driver-dashboard/dashboard-map.tsx`, `driver-dashboard-page.tsx`, `features/rider-dashboard/rider-dashboard-map.tsx`, `features/onboarding/corridor-map.tsx`, `lib/env.ts` |
| Create | `apps/web/src/features/map/map-provider.tsx` (chooses an implementation by flag), `features/map/types.ts` (`MapPoint`, `MapMarker`, `RouteGeometry` — moved from `route-map.tsx`), `features/map/polyline.ts` (encode/decode precision 5, replacing the `maps.geometry.encoding` dependency), `features/map/google/*` (current code moved here unchanged) |
| Safe removals | Delete dead `place-search.tsx` (verified unused). Default `libraries` → `["geometry"]` only (Places is not used). Fix the locate-me marker leak (reuse one marker). |
| Backend | None |
| DB | None |
| Deps | None added |
| Env | Add `NEXT_PUBLIC_MAP_PROVIDER` (default `google`) |
| Tests | Unit: `polyline.ts` round-trip against known Google-encoded fixtures (compatibility with stored `encodedPolyline`). Typecheck. Manual: route planner, discovery, both dashboards and onboarding render identically with the key set and unset. |
| Risks / rollback | Pure refactor, so revert the commit. Risk: missing a `google.maps` reference. Mitigate with a `grep -r "google.maps\|@vis.gl"` gate that must only hit `features/map/google/`. |

## M2 — MapLibre rendering

**Goal**: MapLibre renders all five maps with markers, radius circles, draggable stops and straight-line geometry (parity with today).

| Area | Detail |
|---|---|
| Create | `features/map/maplibre/map-view.tsx`, `layers/route-line.tsx`, `layers/stop-markers.tsx`, `layers/radius-circle.ts` (polygon approximation), `controls.tsx` (zoom, locate, **visible attribution**), `features/map/map-config.ts` |
| Modify | `features/map/map-provider.tsx` (add implementation), `app/globals.css` (import `maplibre-gl.css`), `next.config.ts` if CSP/headers are later added for tile hosts |
| Backend | None |
| DB | None |
| Deps | `maplibre-gl` (pinned) in `apps/web`. Optionally `react-map-gl` (pinned) if its Next 16 compatibility is confirmed; otherwise use thin hooks around `maplibregl.Map`. |
| Env | `NEXT_PUBLIC_MAP_STYLE_URL` (default OpenFreeMap Positron/Liberty style URL), `NEXT_PUBLIC_MAP_PROVIDER=maplibre` on staging |
| Tests | Playwright smoke: map canvas present, markers count = stops + 2, drag stop → `onStopMove` called. Lighthouse on a mid-tier mobile profile (LCP and JS size vs Google baseline). Attribution visible at 360 px width. |
| Risks / rollback | WebGL unavailable on very old devices: show the stop list plus a static notice. Tile host outage: env switch to an alternate style URL. **Rollback = flip flag to `google`.** The Traffic layer disappears under MapLibre; this needs product sign-off. |

## M3 — Karachi predefined locations catalogue and search

**Goal**: verified Places in Postgres, searchable through the API, used by pickers.

| Area | Detail |
|---|---|
| DB | New migration `services/api/prisma/migrations/<ts>_places_catalogue/`: `Place` model + enums (see `COMMUCIRCLE_PREDEFINED_LOCATIONS_DESIGN.md` §2), `pg_trgm` extension + GIN indexes (raw SQL), nullable `RouteStop.placeRefId`, `DailyRoute.homePlaceRefId`, `destPlaceRefId`. Additive only. |
| Backend create | `services/api/src/geo/geo.module.ts`, `geo.controller.ts` (`GET /v1/geo/places/search`), `places.service.ts`, `geo.dto.ts`. Register in `app.module.ts`. Admin endpoints under the existing `admin/` module: list candidates, approve/adjust/reject. |
| Backend modify | `community/community-areas.service.ts`: stop overwriting lat/lng (demand-signal only). `daily-routes.service.ts`/`.dto.ts`: accept optional `placeRefId`. |
| Seed | `services/api/prisma/seed-places-karachi.ts` reads a **reviewed CSV** (`services/api/prisma/data/karachi-places.csv`) with source and licence columns. The CSV is produced by the verification workflow, **not** generated with guessed coordinates. |
| Frontend | New `features/map/place-search-box.tsx` (accessible combobox: `role="combobox"`, `aria-activedescendant`, 48 px rows). It replaces the Province/City/Area cascade **for Karachi only** at first. `area-location-picker.tsx` stays for other cities. |
| Deps | None (Postgres `pg_trgm` is built in) |
| Env | None |
| Tests | Service unit tests for ranking (exact > alias > prefix > trigram; Urdu/Roman-Urdu normalisation). Authz test (search requires auth; admin endpoints require admin). Migration up/down on a copy of the prod schema. |
| Risks / rollback | The catalogue starts small, so the "Pick on map" fallback is always offered. The migration is additive, so rollback is to stop calling the endpoint and leave the columns null. |

## M4 — Geocoding and autocomplete (Photon)

| Area | Detail |
|---|---|
| Infra | New geo VPS (4 vCPU / 8 GB / 80 GB SSD, estimate). `deploy/geo/docker-compose.geo.yml` with `photon` (Pakistan data, built from Geofabrik's `pakistan-latest.osm.pbf` via Nominatim import, or a GraphHopper country dump if one exists for PK: **to verify**). Firewall: only the API host can reach it. |
| Backend create | `geo/photon.client.ts` (timeout 1.5 s, circuit breaker, bbox bias to Pakistan, `lang=en`), `GET /v1/geo/reverse` (nearest verified Place ≤300 m, else Photon reverse). Merge logic in `places.service.ts` (catalogue first). |
| Frontend | `place-search-box.tsx` adds Photon results (labelled with area), 250 ms debounce, min 2 chars, aborts stale requests. Pin label "Near X · N m" from `/reverse`. |
| Env (API) | `PHOTON_BASE_URL`, `GEO_REQUEST_TIMEOUT_MS` |
| Tests | Contract test with recorded Photon fixtures. Fallback test (Photon down → catalogue-only, no 500). Rate-limit test. |
| Risks / rollback | Photon outage degrades to catalogue-only. Unset `PHOTON_BASE_URL` to disable. Dev may use `photon.komoot.io` sparingly (fair use), **never in production**. |

## M5 — Routing and route geometry (OSRM)

| Area | Detail |
|---|---|
| Infra | `osrm` service on the geo VPS (car profile, MLD). `deploy/geo/build-osrm.sh` downloads the Geofabrik Pakistan pbf → `osrm-extract`/`partition`/`customize`, writes a `DATA_VERSION`, and is re-run weekly or monthly (cron or manual). |
| Backend create | `geo/osrm.client.ts`, `geo/route-cache.ts` (Postgres table `route_cache` or in-memory LRU; key = hash(points rounded 5dp + profile + dataVersion)), `POST /v1/geo/route` (≤12 waypoints, Pakistan bbox, returns polyline, distance, duration, `legs[]`, `snapped[]`). |
| DB | Additive: `DailyRoute.geometrySource`, `geometryDataVersion`. Optional `route_cache` table. |
| Backend modify | `daily-routes.service.ts`: on create/update, if the client sent no OSRM geometry, compute server-side (source of truth). Mark old rows `straight_line`. |
| Frontend | `RouteMap` `DirectionsLayer` replacement calls `/v1/geo/route` (debounced) and calls `onGeometry` with **real** distance and duration. The UI shows "≈ N min typical (no live traffic)". |
| Env (API) | `OSRM_BASE_URL` |
| **Not changed** | `lib/commute-pricing.ts` keeps haversine × ROAD_FACTOR. Using road distance for fares is a separate, explicitly approved pricing change. |
| Tests | Fixture tests (Karachi pairs: Malir Cantt → I.I. Chundrigar; Gulshan → Clifton). Assert distance > haversine and legs count = waypoints − 1. Timeout and fallback test (OSRM down → straight line with `geometrySource: "straight_line"` and a visible "approximate path" label). |
| Risks / rollback | OSRM free-flow ETAs underestimate Karachi peak traffic, so the label must be honest. Rollback: unset `OSRM_BASE_URL` and the client reverts to the straight line. |

## M6 — Captain (Driver) multi-stop route builder

| Area | Detail |
|---|---|
| Modify | `features/routes/route-planner-page.tsx`, `use-route-draft.ts`, `map/stop-list.tsx` (keep up/down; add a drag handle with keyboard-accessible reorder), `suggest-corridor-stops.ts` (project verified Places onto the **decoded OSRM polyline** instead of the straight segment), `map/corridor-stops-picker.tsx` |
| Create | `features/map/pin-adjust-sheet.tsx` (fixed-centre-pin adjust on mobile; label "Near X"; optional free-text note) |
| Remove | `landmark-resolve.ts › landmarkOffset` fake-offset path. Typed landmarks become a **note** on a user-confirmed pin. The 7 hard-coded pins go into the catalogue as `candidate`s for review. |
| Backend | `daily-routes.dto.ts` gains optional `pickupNote` per stop (additive column `RouteStop.note String?`) |
| Tests | Reducer tests for add/reorder/remove (sequence integrity). E2E: create a 3-stop route → saved polyline legs = 3. a11y: reorder via keyboard, screen-reader announcement. |
| Risks / rollback | UX regression risk, so keep the old picker behind the flag for one release. |

## M7 — Circler (Rider) route visualisation and stop selection

| Area | Detail |
|---|---|
| Modify | `features/discovery/discovery-map.tsx`, `discovery-page.tsx`, `features/rider-dashboard/rider-dashboard-map.tsx`; `services/api/src/discovery/discovery.service.ts` (return per-stop leg offsets) |
| Create | `features/map/layers/segment-highlight.tsx` (slice polyline between board and alight stops) |
| Backend | Read-only use of stored `legs`, or recompute from polyline. **No changes to matching weights, seat counts or request lifecycle.** Optional later: nearest-point-on-polyline helper in `discovery/geo.ts` for "walk to route" hints. |
| Privacy | Fuzz Captain home/destination to area level (300 m) in discovery responses until a request is accepted. Server-side enforcement plus a test. |
| Tests | Segment slicing unit tests. Authz/privacy test (exact home coordinates absent for non-accepted riders). Visual check on 360 px. |
| Risks / rollback | Flagged. Rollback = old discovery map. |

## M8 — Testing, performance, accessibility and deployment

| Area | Detail |
|---|---|
| Perf | Lazy-load MapLibre on map routes only (dynamic import). Budget: map JS ≤ ~250 KB gz (verify vs actual). Tile caching via HTTP headers. API route cache hit-rate metric. |
| a11y | WCAG 2.2 AA: every map has a list equivalent, focusable markers with labels ("Pickup 2, Nipa Chowrangi, 08:10"), `prefers-reduced-motion`, contrast of route line on basemap ≥ 3:1. |
| Deploy | `deploy/docker-compose.prod.yml`: **no** heavy geo services on the shared VPS. Add `PHOTON_BASE_URL`, `OSRM_BASE_URL` to the API env and `NEXT_PUBLIC_MAP_STYLE_URL`, `NEXT_PUBLIC_MAP_PROVIDER` as **build ARGs** in `deploy/Dockerfile` (`web-build` stage), because `NEXT_PUBLIC_*` is inlined at build time. This also fixes the inferred missing-key issue. Update `deploy/.env.production.example` and `deploy/README.md`. |
| Optional | Self-hosted Pakistan PMTiles served by host nginx (`deploy/nginx-commucircle.conf` location with range requests), then switch `NEXT_PUBLIC_MAP_STYLE_URL`. |
| Decommission | After 2 stable weeks on MapLibre: remove `@vis.gl/react-google-maps`, `@types/google.maps`, `features/map/google/*` and `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, and disable the Google Cloud Maps APIs (Google *Sign-In* is separate and untouched). |
| Monitoring | Health checks for Photon and OSRM in `health.controller.ts` (degraded, not down). Alert on circuit-breaker open. |
| Rollback | Flags at every layer. Google code is kept until the decommission step. |

---

## Dependency and sequencing summary

```text
M1 ─► M2 ─┬─► M5 ─► M6 ─► M7 ─► M8
          └─► M3 ─► M4 ─┘
```

M3 (catalogue) can begin **in parallel with M1/M2** on the data side (sourcing and verifying the Karachi CSV), because it needs no code.

## Open decisions for the product owner

1. Accept losing the live **traffic layer**? (Recommended: yes, and label ETAs honestly.)
2. Budget approval for a separate **geo VPS** (~US$15–40/month estimate).
3. Who does **field verification** of gates: staff, or trusted Captains with a review step?
4. Confirm whether production currently shows the "Configure Google Maps" state (inferred from the Docker build).
5. Provide the Yango and Bykea mobile screen recordings listed in the two reverse-engineering docs.
