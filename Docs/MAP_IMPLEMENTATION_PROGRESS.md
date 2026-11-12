# Map Implementation Progress

Tracks delivery of `Docs/COMMUCIRCLE_MAP_IMPLEMENTATION_PLAN.md`.

| Milestone | Status | Date |
|---|---|---|
| M1 — Provider abstraction (no behaviour change) | **Approved** (Google kept as rollback) | 2026-11-10 |
| M2 — MapLibre rendering | **Approved** | 2026-11-10 |
| M3 — Predefined locations (Karachi) | **Approved** | 2026-11-10 |
| M4 — Geocoding and location autocomplete | **Implemented, awaiting approval** | 2026-11-11 |
| M5 — Open-source routing engine | **Implemented, awaiting approval** | 2026-11-11 |
| M6 — Captain multi-stop route builder | **Implemented, awaiting approval** | 2026-11-11 |
| M7 — Circler route discovery map | **Implemented, awaiting approval** | 2026-11-11 |
| M8 — Production hardening and Google retirement readiness | **Implemented, awaiting approval** | 2026-11-11 |

Missing document: `Docs/MAP_FINAL_TECHNICAL_REVIEW.md` does **not exist** in the repo. It was referenced as "if present" and nothing was invented in its place.

---

## M1 — Provider abstraction

### What was implemented

1. **Provider-neutral map layer** in `apps/web/src/features/map/`:
   - `types.ts`: `LatLng`, `RouteGeometry` (moved out of the route map), `MapProviderId`, `DEFAULT_MAP_CENTER`.
   - `polyline.ts`: our own Encoded Polyline (precision 5) encoder/decoder. It is format-compatible with Google's `geometry.encoding` and OSRM's `geometries=polyline`, so existing `DailyRoute.encodedPolyline` values keep working under any renderer.
   - `map-provider.tsx`: `resolveMapProvider()`, `isMapAvailable()` and `<MapProvider>`, driven by `NEXT_PUBLIC_MAP_PROVIDER`.
2. **Google implementation isolated** in `features/map/google/`. All `@vis.gl/react-google-maps` and `google.maps` usage now lives only here.
3. **Facades at the original import paths** (`RouteMap`, `DiscoveryMap`, `DashboardMap`, `RiderDashboardMap`, `CorridorMap`) select the implementation by provider. Pages kept their component imports.
4. **Pages** (`route-planner-page.tsx`, `discovery-page.tsx`, `driver-dashboard-page.tsx`) use `MapProvider` / `isMapAvailable()` instead of `GoogleMapsProvider` / `getGoogleMapsApiKey()`.
5. **Safe removals and fixes** (from the plan):
   - Deleted dead `routes/map/place-search.tsx` (Google Places Autocomplete). It was verified to be imported nowhere.
   - The Google loader now requests **no extra libraries** by default. `places` is unused and `geometry` is replaced by `polyline.ts`. Previously the driver dashboard loaded `places` + `geometry`, and the planner and discovery pages loaded `geometry`.
   - Fixed the locate-me leak in `map-controls.tsx`: one "You are here" marker is reused and removed on unmount, instead of a new marker per tap.

### Behaviour changes (intentional, minimal)

- Encoded route polylines are decoded by `polyline.ts` and no longer depend on the Google `geometry` library being loaded. Before, a screen without that library silently fell back to a straight line. Now the stored geometry is always drawn. Malformed polylines still fall back to a straight line via the existing `try/catch`.
- The flag value `maplibre` is accepted but **falls back to Google** (a console warning appears in development only) until M2 delivers MapLibre. Unknown values also fall back to `google`.
- No visual, routing, matching, pricing, auth, booking or API change. No backend or database change.

### Files

**Created**

- `apps/web/src/features/map/types.ts`
- `apps/web/src/features/map/polyline.ts`
- `apps/web/src/features/map/polyline.test.mjs`
- `apps/web/src/features/map/map-provider.tsx`
- `apps/web/src/features/map/google/google-corridor-map.tsx` (Google part split out of `onboarding/corridor-map.tsx`)
- Facades (new content at the old paths): `features/routes/map/route-map.tsx`, `features/discovery/discovery-map.tsx`, `features/driver-dashboard/dashboard-map.tsx`, `features/rider-dashboard/rider-dashboard-map.tsx`

**Moved with `git mv`** (history kept; only import paths, export names and the polyline/leak/library edits changed)

| From | To |
|---|---|
| `features/routes/map/google-maps-provider.tsx` | `features/map/google/google-maps-provider.tsx` |
| `features/routes/map/google-maps.ts` | `features/map/google/google-maps.ts` |
| `features/routes/map/map-controls.tsx` | `features/map/google/map-controls.tsx` |
| `features/routes/map/route-map.tsx` | `features/map/google/google-route-map.tsx` (`GoogleRouteMap`) |
| `features/discovery/discovery-map.tsx` | `features/map/google/google-discovery-map.tsx` (`GoogleDiscoveryMap`) |
| `features/driver-dashboard/dashboard-map.tsx` | `features/map/google/google-dashboard-map.tsx` (`GoogleDashboardMap`) |
| `features/rider-dashboard/rider-dashboard-map.tsx` | `features/map/google/google-rider-dashboard-map.tsx` (`GoogleRiderDashboardMap`) |

**Modified**

- `apps/web/src/lib/env.ts`: adds `NEXT_PUBLIC_MAP_PROVIDER`
- `apps/web/src/features/onboarding/corridor-map.tsx`
- `apps/web/src/features/routes/route-planner-page.tsx`
- `apps/web/src/features/discovery/discovery-page.tsx`
- `apps/web/src/features/driver-dashboard/driver-dashboard-page.tsx`
- `apps/web/package.json`: adds a `test` script only

**Deleted**

- `apps/web/src/features/routes/map/place-search.tsx`

### Dependencies

- **None added or removed.** `package.json` dependencies and `pnpm-lock.yaml` are unchanged.
- `node_modules` were absent on this machine and were restored with `pnpm install --frozen-lockfile`, which installs exactly what the existing lockfile specifies.

### Environment variables

| Variable | Where | Values | Default | Note |
|---|---|---|---|---|
| `NEXT_PUBLIC_MAP_PROVIDER` | web (public, **inlined at build time**) | `google` \| `maplibre` | `google` | `maplibre` falls back to Google until M2. Unknown values fall back to `google`. Not added to any production env file or Docker build ARG (M8 handles deploy wiring). |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | web | unchanged | — | Still required for the Google renderer. |

No production environment variables were changed.

### Tests and results

| Check | Command | Result |
|---|---|---|
| Polyline unit tests | `pnpm --filter web test` | **PASS: 6/6.** Google's reference vector encodes and decodes exactly, Karachi round-trip works, 5-dp rounding, empty input, truncated input throws. |
| Flag parsing | `getPublicEnv()` with `""`, `google`, `maplibre`, `bogus` | **PASS:** `google`, `google`, `maplibre`, `google` |
| Typecheck | `pnpm --filter web typecheck` | **PASS** (0 errors) |
| Lint | `pnpm --filter web lint` | **FAILS: 15 errors, 5 warnings, all pre-existing.** M1 introduced **0** new problems. This was verified by linting the committed (HEAD) versions of the three edited pages via stdin, which give the identical findings shifted by 3 lines. The remaining problems are in files M1 did not touch (`google-button.tsx`, `chat-panel.tsx`, `area-location-picker.tsx`, `routes-list-page.tsx`, …). All new and moved map files lint clean. |
| Production build | `pnpm --filter web build` | **PASS:** 35 routes generated |
| Runtime smoke (production build, `next start`, built-in browser) | Visit `/`, `/routes/new`, `/dashboard`, `/rides`, `/onboarding/driver` | Landing page renders. Map routes load and redirect to `/sign-in` via the unchanged AuthGate. **No client-side exceptions.** The only console errors are 500s from `/v1/me`, because no API runs locally (`ECONNREFUSED :3001`). |

**Not verified (and why)**

- **Actual Google map rendering and route editing (drag stops, save route)** could not run here:
  - No `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` exists on this machine.
  - The map screens require a signed-in session, which needs the API and Postgres.
  - The Docker daemon is not running. Docker Desktop was not started without asking.

  **Needs a manual check with a real key and a running API:**
  1. Route planner: map shows, a stop can be dragged, the route saves.
  2. Discovery: the selected match draws its stored polyline.
  3. Driver dashboard: the route polyline draws, and locate-me can be tapped twice with only one blue marker.
  4. Onboarding corridor preview: renders the map with a key and the SVG fallback without one.

### Known issues / notes

- During verification, an attempt to lint the pre-change baseline with `git stash` conflicted with the new facade files and left conflict markers in four moved Google files. They were **regenerated from the committed originals with the same scripted edits** and checked by a line-by-line diff against HEAD. The test, typecheck and build results above were run on the repaired files. No other files were affected, and the working tree and index are clean of markers.
- Some M1 changes are **staged** in the git index (a side effect of `git mv`). **Nothing has been committed.**
- Facade prop types are currently derived from the Google implementations (`ComponentProps<typeof GoogleX>`). M2 should move them into `features/map/types.ts` once a second implementation exists.
- `RiderDashboardMap` is not mounted by any page (pre-existing; kept for M7).
- The planner still shows the copy "Google Map couldn't load (billing/API key)" on map failure. That is accurate while Google is the only renderer; it should become provider-neutral in M2.
- The Google `TrafficLayer` is still on in discovery and the driver dashboard. Removing it is an M2 product decision.

### Remaining work for M2

1. Add `maplibre-gl` (exact pinned version) and confirm Next 16 compatibility (CSS import, client-only dynamic import).
2. Implement `features/map/maplibre/*` (map view, route line, numbered draggable stop markers, radius circles, controls with **visible OSM/OpenMapTiles attribution**). Then wire it into each facade's `switch` and `MapProvider`.
3. Make `isMapAvailable()` return `true` for MapLibre (no key needed), and add `NEXT_PUBLIC_MAP_STYLE_URL` (OpenFreeMap style by default).
4. Remove the `maplibre` → Google fallback in `resolveMapProvider()`.
5. Move facade prop types into `features/map/types.ts`, and make the map-failure copy provider-neutral.
6. Test on staging with `NEXT_PUBLIC_MAP_PROVIDER=maplibre`. Rollback = set it back to `google`.

---

## M2 — MapLibre rendering

**Status**: implemented behind `NEXT_PUBLIC_MAP_PROVIDER=maplibre`. **Google remains the default** and the rollback (`NEXT_PUBLIC_MAP_PROVIDER=google` or unset). Nothing committed or deployed.

Note: the brief referenced `Docs/MAP_IMPLEMENTATION_PLAN.md`, which does not exist. The plan is `Docs/COMMUCIRCLE_MAP_IMPLEMENTATION_PLAN.md`, and that is the file used.

### Pre-flight check of the M1 working tree

- Staged: exactly the 14 M1 paths. Unstaged: none.
- No conflict markers anywhere under `apps/`, `services/`, `packages/` or `Docs/`. No stashes.
- Unrelated untracked files (`scoop_*.html/js`, `poparide_headers.txt`) pre-date this work and were not staged or touched.
- **M1 changes are still staged and all M2 changes are unstaged**, so the two milestones can be reviewed or committed separately.

### Tile provider verification (OpenFreeMap, checked 2026-11-10)

| Question | Finding | Source |
|---|---|---|
| Usage policy | Free public instance; "no limits on the number of map views or requests"; no registration, API keys or cookies. Offline downloads are capped at 3,000 tiles / 50 MB per download, 4 parallel requests, with a unique User-Agent. | openfreemap.org (home, FAQ), openfreemap.org/tos (updated 2026-10-14) |
| Commercial use | FAQ: "Is commercial usage allowed? **Yes.**" | openfreemap.org |
| Attribution | The tile TileJSON (`tiles.openfreemap.org/planet`) declares: *OpenFreeMap © OpenMapTiles Data from OpenStreetMap* (with links). MapLibre's attribution control renders it automatically. | Fetched TileJSON |
| Rate limits / availability | No published rate limit. ToS: provided "as-is" with no warranty of availability, and the service "may discontinue it at any time without notice". Requests may go through Cloudflare. | ToS |
| Production suitability | **Acceptable as the default for staging and early production, not as a guaranteed dependency.** There is no SLA and it can be discontinued. Mitigations: the style is env-configurable (`NEXT_PUBLIC_MAP_STYLE_URL`); a style failure degrades to "The map couldn't load" while saving still works; M8 plans a self-hosted Pakistan PMTiles fallback. Please consider an OpenFreeMap sponsorship if it is used in production. | — |

Chosen default style: `https://tiles.openfreemap.org/styles/positron` (calm, light, warm-neutral; fits constitution D5). It loaded with Urdu and English labels for Karachi.

### What was implemented

1. **Dependency**: `maplibre-gl` **pinned to `6.15.0`** (published 2026-10-18; newer 6.16/6.17 were less than 3 weeks old). BSD-3-Clause, no API key, no telemetry. The lockfile gained only additions (166 lines, 0 deletions), so no other package versions moved.
2. **Next.js 16 integration** (verified against `node_modules/next/dist/docs` on `NEXT_PUBLIC_*` inlining):
   - `maplibre-gl` is loaded with a **dynamic `import()` inside effects**. It never evaluates during SSR and is only downloaded by screens that show a map.
   - MapLibre 6's ESM build loads its web worker as a sibling file of its own bundle, which breaks once Next bundles it. `apps/web/scripts/copy-maplibre-worker.mjs` copies the pinned worker to `public/vendor/maplibre/` before `dev` and `build`. The output is gitignored and ESLint-ignored. At runtime `setWorkerUrl("/vendor/maplibre/maplibre-gl-worker.mjs?v=<version>")` is called, a same-origin module worker. The Docker `web-build` stage runs the same `build` script and copies `public/`, so the worker ships with the image.
   - MapLibre 6 requires **WebGL 2** (verified in the bundle: there is no WebGL 1 fallback). This is probed before map creation.
3. **MapLibre implementation** in `apps/web/src/features/map/maplibre/`:
   - `maplibre-loader.ts`: lazy loader, worker URL, WebGL 2 probe, and Google→MapLibre zoom conversion (−1, because of 512 px vs 256 px tiles) so the initial framing matches the Google screens.
   - `maplibre-canvas.tsx`: client-only map with a context (`useMaplibre`) mirroring `@vis.gl` `<Map>` + `useMap()`. It covers the style URL from env, an **always-expanded attribution control (bottom-left, `compact: false`, never behind a toggle)**, rotation and pitch disabled, a map-click callback, and failure UI.
   - `maplibre-layers.tsx`: `PinMarker` (labelled circular DOM marker; draggable; clickable as a real `<button>` with an accessible name), `LineLayer` (solid, or dashed for walk hints), `RadiusCircle` (64-segment polygon), and `FitBounds` (animated 300 ms, instant under `prefers-reduced-motion`).
   - `maplibre-controls.tsx`: zoom ± and current location, with the same classes and positions as the Google controls and a single reused "You are here" marker.
   - One component per screen: `maplibre-route-map.tsx`, `maplibre-discovery-map.tsx`, `maplibre-dashboard-map.tsx`, `maplibre-rider-dashboard-map.tsx`, `maplibre-corridor-map.tsx`. Each keeps the **same props, labels, colours, sizes, padding and controls placement** as its Google counterpart. Stored `encodedPolyline` values are drawn through the shared `features/map/polyline.ts`, with the same straight-line fallbacks.
4. **Facades** (`RouteMap`, `DiscoveryMap`, `DashboardMap`, `RiderDashboardMap`, `CorridorMap`) select MapLibre when the flag is `maplibre`, and Google otherwise.
5. **`resolveMapProvider()`** now returns the real `maplibre` selection (the M1 fallback to Google was removed). **`isMapAvailable()`** is true for MapLibre without any Google key; for Google it is unchanged (key required). The check is config-only, so server and client render identically.
6. **Provider-neutral failures**:
   - New `reportMapFailure()` / `useMapFailure()` in `map-provider.tsx`.
   - Google auth/billing failures (`gm_authFailure`) and MapLibre failures (no WebGL 2, style or worker load errors before first render) both arrive through the same hook.
   - The route planner uses it instead of its own Google-only `gm_authFailure` effect.
   - The copy changed from "Google Map couldn't load (billing/API key)" to **"The map couldn't load. Saving still works."**
   - A failed MapLibre map shows "The map couldn't load." in place and hides its controls.
7. **Env**: `NEXT_PUBLIC_MAP_STYLE_URL` added to `lib/env.ts`, defaulting to the OpenFreeMap positron style. Empty or invalid values fall back to the default.

### Behaviour differences vs Google (intentional, documented)

- **No traffic layer** under MapLibre (`showTraffic` is accepted and ignored). There is no free traffic equivalent; this is the product decision recorded in the architecture doc.
- No Google POI icons or Places. The basemap is OSM-based (OpenMapTiles schema).
- `FitBounds` caps the zoom (Google 17) so a single point doesn't zoom to street level. Google would zoom further in that case.
- Map rotation and pitch are disabled to match Google's flat behaviour.

### Files

**Created**

- `apps/web/scripts/copy-maplibre-worker.mjs`
- `apps/web/src/features/map/maplibre/maplibre-loader.ts`
- `apps/web/src/features/map/maplibre/maplibre-canvas.tsx`
- `apps/web/src/features/map/maplibre/maplibre-layers.tsx`
- `apps/web/src/features/map/maplibre/maplibre-controls.tsx`
- `apps/web/src/features/map/maplibre/maplibre-route-map.tsx`
- `apps/web/src/features/map/maplibre/maplibre-discovery-map.tsx`
- `apps/web/src/features/map/maplibre/maplibre-dashboard-map.tsx`
- `apps/web/src/features/map/maplibre/maplibre-rider-dashboard-map.tsx`
- `apps/web/src/features/map/maplibre/maplibre-corridor-map.tsx`

**Modified**

| File | Change |
|---|---|
| `apps/web/package.json` | `maplibre-gl` 6.15.0 (exact); `dev` and `build` run the worker copy first |
| `pnpm-lock.yaml` | additions only |
| `apps/web/.gitignore` | ignore `public/vendor/maplibre/` |
| `apps/web/eslint.config.mjs` | ignore `public/vendor/**` |
| `apps/web/src/lib/env.ts` | `NEXT_PUBLIC_MAP_STYLE_URL`, `DEFAULT_MAP_STYLE_URL` |
| `apps/web/src/features/map/map-provider.tsx` | real MapLibre selection, availability, failure signal |
| Four facades + `onboarding/corridor-map.tsx` | MapLibre branch |
| `apps/web/src/features/routes/route-planner-page.tsx` | `useMapFailure` and provider-neutral copy |

**Unchanged**: all Google implementation files in `features/map/google/` (the rollback path), and all backend, database, booking, pricing, matching and seat code.

### Environment variables

| Variable | Values | Default | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_MAP_PROVIDER` | `google` \| `maplibre` | `google` | Inlined at **build** time. Rollback = rebuild with `google`. |
| `NEXT_PUBLIC_MAP_STYLE_URL` | any style JSON URL | `https://tiles.openfreemap.org/styles/positron` | Inlined at build time. Lets us switch tile host (e.g. self-hosted PMTiles in M8) without code changes. |

No production env files, Docker build ARGs or deploy configs were changed (M8 scope).

### Tests and results

| Check | Result |
|---|---|
| `pnpm --filter web typecheck` | **PASS** |
| `pnpm --filter web test` (polyline) | **PASS: 6/6** |
| ESLint on all 29 changed/new map files | **0 problems** |
| Full `pnpm --filter web lint` | 15 errors / 5 warnings: **identical to the pre-M2 baseline**, all in untouched files (see M1 section) |
| `pnpm --filter web build` (default `google`) | **PASS** (35 routes; clean `.next`) |
| `NEXT_PUBLIC_MAP_PROVIDER=maplibre pnpm build` | **PASS** |

**MapLibre runtime smoke test** (production build via `next start`, built-in browser). A **temporary** page rendered the real `RouteMap`, `DiscoveryMap`, `DashboardMap` and `CorridorMap` facades with Karachi fixture data, because the real screens need sign-in plus a running API and DB, which were not available. The page was **deleted afterwards** and the app rebuilt cleanly without it.

| Check | Result |
|---|---|
| Style, sprites, glyphs, TileJSON and vector tiles from OpenFreeMap | All HTTP 200; 36+ `.pbf` requests |
| Worker loaded from `/vendor/maplibre/maplibre-gl-worker.mjs?v=6.15.0` | 200 |
| All four maps render the Karachi basemap with Urdu and English labels | ✔ (screenshot) |
| Encoded polylines drawn (route, discovery selected route, dashboard) | ✔ |
| Markers: route `H,1,D,W`; discovery `You,To,1,2`; dashboard `H,1,W,R`; corridor `A,1,B` | ✔ all inside their maps after the initial fit |
| Attribution "OpenFreeMap © OpenMapTiles Data from OpenStreetMap" visible, not compact, on all 4 maps | ✔ |
| Drag pickup stop → `onStopMove` fired, draft updated, `onGeometry` re-encoded the polyline | ✔ |
| Map click with pick mode **off** adds nothing; with pick mode **on**, `onMapPick` fires and new pin "2" appears | ✔ |
| Discovery match pins are `<button>`s with names ("Match 2"); click → `onSelectMatch`, label "Match 2 (selected)" | ✔ |
| Zoom controls present and clickable; selecting a match does not move the camera | ✔ |
| **Failure path**: build with a broken style URL → each map shows "The map couldn't load."; `useMapFailure` receives "AJAXError (404) …" | ✔ |
| **Rollback path**: default `google` build → no MapLibre, worker or OpenFreeMap request is made; with no Google key the map is reported unavailable, exactly like the real pages' guard | ✔ |

During testing, the map container initially rendered at 0 px height because `maplibre-gl.css` forces `position: relative` on the container. This was fixed by sizing the container explicitly and verified in the runs above.

**Not verified (and why)**

- **The real signed-in screens** (route planner, discovery, driver dashboard, onboarding) with a live API. No API, DB or Docker daemon was running, and creating sessions was out of scope. The same facades and components were exercised through the temporary harness instead.
- **Google rendering with a real key.** No key exists on this machine. The Google code is byte-identical to M1.
- **The WebGL-2-unavailable path.** It can't be emulated in this browser. The code path calls the same `fail()` as the verified style-failure path.
- **Geolocation** ("current location" button): browser permission prompt; not exercised.
- **Real phone touch-drag.** Desktop mouse dragging was verified; MapLibre markers support touch natively.

### Known issues / follow-ups

- **OpenFreeMap has no SLA.** See the suitability row above. A self-hosted fallback is planned for M8.
- The CSS (`maplibre-gl.css`) is bundled with the map facades even in Google mode (small). The JS is lazy.
- The worker copy relies on `pnpm build`/`dev` scripts. Running `next build` directly would skip it, and MapLibre maps would then fail (the failure is handled gracefully). The Dockerfile uses `pnpm --filter web build`, so it is covered.
- **Confirmed in M8 and fixed**: the production `web` stage copied `public/` to `/app/public` while `server.js` lives in `/app/apps/web`. Against that server, the worker and a landing image returned **404**. Copying `public` to `apps/web/public` returned **200** (worker 518,806 bytes, `hero-car.png` 1,047,324 bytes). The Dockerfile now uses that path. A full production image was not rebuilt and was not deployed.
- Facade prop types are still derived from the Google components (`ComponentProps<typeof GoogleX>`). Moving them to `features/map/types.ts` is a cosmetic follow-up with no behaviour impact.
- PinMarker sizes match Google's (22–30 px). Constitution D7's ≥48 px target applies to primary actions; enlarging marker hit areas is a design decision for M6/M8.

### Remaining work for M3 (not started)

The Karachi predefined locations catalogue: Prisma `Place` model and additive migration, `pg_trgm` search API, and a reviewed and sourced CSV seed. Geocoding (M4) and routing (M5) remain later milestones.

---

## M3 — Predefined locations catalogue (Karachi)

**Status**: implemented and tested against a local PostgreSQL 16 (docker-compose). **Not deployed. Migration not applied to any shared or production database. Nothing committed.** Full design-as-built: `Docs/COMMUCIRCLE_PREDEFINED_LOCATIONS_DESIGN.md` §7.

### What was implemented

| Layer | Files |
|---|---|
| Schema | `services/api/prisma/schema.prisma`: `Place` model + `PlaceCategory`, `PlaceVerification` enums (**+71 lines, 0 changed**) |
| Migration | `services/api/prisma/migrations/20261110120000_places_catalogue/migration.sql`: **additive only** (`CREATE EXTENSION IF NOT EXISTS pg_trgm`, 2 enums, `places` table, 9 indexes incl. trigram GIN, 7 CHECK constraints). No existing table altered. |
| Shared logic | `services/api/src/places/place-text.ts`: normalisation, search text, coordinate / city-bounds validation, CSV parser, seed-row validation (pure, unit-tested) |
| API | `services/api/src/places/places.{module,controller,service,dto}.ts`; registered in `src/app.module.ts` |
| Seed | `services/api/prisma/seed-places.ts` (`pnpm --filter api prisma:seed:places`) |
| Dataset | `services/api/prisma/data/karachi-places.csv` (seeded), `karachi-places.rejected.csv` (review queue, not seeded), `build-karachi-places.mjs` (reproducible builder) |
| Tests | `services/api/test/place-text.test.ts`, `services/api/test/places.db.test.ts`, `services/api/test/fixtures/places-fixture.csv` (synthetic "Test …" places only) |
| Web data layer | `apps/web/src/features/places/types.ts`, `apps/web/src/features/places/places-api.ts`. These contain API functions, query keys, `usePlaceSearch` / `usePopularPlaces` hooks and `catalogPlaceToPoint()`. **No UI** and no route-builder changes. |
| Scripts | `services/api/package.json`: `prisma:seed:places`, `test` (Node's built-in runner via existing `ts-node`). **No dependencies added.** |

### API (all authenticated: global `AuthGuard`, default deny; read-only)

| Endpoint | Purpose | Validation |
|---|---|---|
| `GET /v1/places/search?q&category&city&area&nearLat&nearLng&radiusM&limit&offset` | Name / alias / keyword / Urdu search with typo tolerance; category, city, area and proximity filters; pagination (`hasMore`) | `q` ≤ 80 chars (≥ 2 after normalisation); `limit` 1–50 (default 20); `offset` 0–1000; `radiusM` 100–50,000; near params must come together; unknown params rejected. Rate limit 120 requests/min per account. |
| `GET /v1/places/popular?city&category&limit` | Popular places | `limit` 1–20 (default 10) |
| `GET /v1/places/:id` | One place | UUID; hidden places return 404 |

- Members only ever see `is_active` places that are `desk_verified` or `field_verified`.
- Responses expose member-safe fields only, plus an `attribution` string (ODbL/CC0).
- **No mutation or admin endpoints**: the catalogue changes only through the reviewed seed file.

### Seed dataset and provenance

**Pipeline** (details in the design doc §7.3):
1. OpenStreetMap features (Overpass, ODbL) in Karachi that link to Wikidata.
2. Cross-checked against the Wikidata coordinate (CC0) within a category tolerance.
3. Only agreeing rows are seeded, as `desk_verified`.
4. Names, aliases and Urdu names are copied from the two sources. **No name, alias, address or coordinate was typed by hand.**

**Result (built 2026-11-10): 38 active, desk-verified places.**

| Category | Count | Examples |
|---|---|---|
| airport | 1 | Jinnah International Airport (alias Quaid-i-Azam International Airport) |
| railway_station | 10 | Karachi City, Karachi Cantonment, Drigh Road, Airport, Malir, Malir Cantonment, Landhi, … |
| university | 6 | University of Karachi, Dawood UET, Hamdard, ILMA, Greenwich, Usman Institute of Technology |
| college_school | 3 | Dow International Medical College, Jinnah Medical & Dental College, Pakistan Steel Cadet College |
| hospital | 2 | Jinnah Postgraduate Medical Centre, Lady Dufferin Hospital |
| landmark | 16 | National Stadium, Safari Park, Bagh Ibne Qasim, Empress Market, Hill Park, National Museum, Pakistan Maritime Museum, PAF Museum Park, … |

- OSM/Wikidata agreement ranged from 3 m to 604 m; every row records its measured distance.
- **13 candidates went to the review queue**, never seeded:
  - 7 because OSM and Wikidata disagree beyond tolerance (e.g. Liaquat National Hospital 873 m, Martyrs of Karsaz Monument 10 km);
  - 2 because they are private (Manora Fort, Nishan-e-Pakistan);
  - 1 disused railway station;
  - 1 without a Wikidata coordinate;
  - 2 duplicate OSM objects for the same Wikidata item.
- **Naming review**:
  - The OSM name `museum` was replaced by the Wikidata label "Pakistan Maritime Museum".
  - Bare station names ("Airport", "Malir") now use their Wikidata labels ("Airport railway station" …) to avoid confusion with the airport and the neighbourhood.
  - Both are sourced values, not edits.
- Third-party requests used a generic User-Agent with no personal or project identifiers, applied backoff as Overpass requests, and cached responses outside the repo.

### Tests and results

| Check | Result |
|---|---|
| `pnpm --filter api test` with `TEST_DATABASE_URL=…/commucircle_m3_test`, local docker Postgres 16 | **20/20 pass, 0 skipped** |
| — unit (8) | normalisation and spelling variants, search text, coordinate validation (range, NaN, null island), Karachi bounds, CSV parsing (quotes, CRLF, column count), seed-row validation (bad coordinates, wrong city, missing provenance, bad slug or category, **active ⇒ verified**) |
| — migration | Fresh DB → `prisma migrate deploy` of all **13** migrations succeeds; `pg_trgm`, unique and trigram indexes and all 7 CHECKs present |
| — coordinate validation in DB | Inserts with lat 91, lng 200, a bad slug, or half a pickup pair are rejected by CHECK constraints |
| — seed idempotency / duplicates | Fixture: 6 created, then 0/0/6 (created/updated/unchanged); a tampered row is updated in place with popularity preserved; files with a duplicate slug or out-of-bounds coordinates are rejected with no writes. **Real Karachi CSV: 38 created, then 0 created / 0 updated.** |
| — search | name; **typo** ("campus alpah"); alias; spelling variant ("chorangi" → "chowrangi"); category; area; proximity (`distanceMeters` ≤ radius); pagination (no overlap, `hasMore`); 9 invalid-input cases → 400 |
| — authorization | All three endpoints → 401 without a token; candidate and inactive places never returned (search and by-id 404); responses leak no internal fields |
| Real-data spot check (temp DB) | "karachi university" → University of Karachi; "jinah airport" (typo) → Jinnah International Airport; "quaid e azam airport" (alias) → airport; "cantt station" → Karachi Cantonment Railway Station; "جناح" (Urdu) → Jinnah places; 3 km around KHI → airport (8 m), Airport railway station (2.9 km) |
| API typecheck (src + seed + tests) | Only the **pre-existing** `src/uploads/uploads.module` error (see below); no M3 errors |
| Web typecheck | **PASS** |
| Web lint, changed files (`features/places`) | **0 problems**; full web lint unchanged at the pre-existing 15 errors / 5 warnings |
| Web production build | **PASS** (35 routes) |
| API `nest build` | **FAILS only on the pre-existing missing `uploads` module** (same single error as before M3) |

**Test-database safety**:
- Prisma 6's AI-agent guard refused `prisma migrate reset`. It was **not** bypassed.
- Instead, each test run creates a new uniquely named database (`commucircle_m3_test_<id>`), applies migrations with the non-destructive `migrate deploy`, and drops only that run-created database afterwards.
- Leftover run databases from earlier crashed runs were listed and dropped (only names matching `commucircle_m3_test_*`).
- The developer database `commucircle` was never touched.
- An empty `commucircle_m3_test` database remains, used as the base name.

### Known issues / limitations

1. **Residential areas not yet in the catalogue.** The public Overpass servers stayed overloaded for that query. The builder records the category as "not fetched" instead of guessing. Re-run `node services/api/prisma/data/build-karachi-places.mjs` later (completed categories come from cache), review the diff, then re-seed.
2. **Shopping malls, bus terminals and business districts: 0 rows.** Karachi's OSM objects in these categories carry no Wikidata link, so they cannot be desk-verified by this pipeline. Chowrangis and gates have the same problem. They need the field-verification workflow (design §5), which needs an admin review UI (not in M3).
3. `area` is mostly empty (OSM `addr:*` is sparse); use `nearLat`/`nearLng`/`radiusM` for neighbourhood search.
4. `popularity` is 0 everywhere until usage is linked (M6).
5. Desk verification ≠ field verification: Wikidata coordinates are sometimes derived from OSM. `pickupLat`/`pickupLng` stay empty until field-verified.
6. **Deferred (by M3 scope)**:
   - `RouteStop.placeRefId` and the `DailyRoute` place links;
   - stopping `CommunityArea` lat/lng overwrites;
   - replacing the synthetic `pakistan-geo` / `landmarkOffset` coordinates in the current pickers.

   These belong to M4 and M6.
7. **Pre-existing repo bug, not caused by M3**:
   - The root `.gitignore` rule `**/uploads/**` also ignores the source folder `services/api/src/uploads/`.
   - `uploads.module.ts` was never committed, so a clean checkout of the API does not compile (`app.module.ts` imports it).
   - Fix: narrow the rule to `services/api/uploads/` and commit the module from wherever production was built.
8. Prisma warns that `package.json#prisma` is deprecated in Prisma 7 (pre-existing config).

### Applying M3 locally (not production)

```bash
cd services/api
pnpm prisma:deploy          # applies the additive migration
pnpm prisma:seed:places     # idempotent; safe to re-run
```

### Remaining work for M4

Done. See **M4 — Geocoding and location autocomplete** below. Routing (M5) and the route-builder rewrite (M6) are not started.

---

## M4 — Geocoding and location autocomplete

**Status**: implemented and unit-tested. **Not deployed. No production env, Docker, or compose file was changed. Nothing committed.**

The provider layer and the autocomplete component were already in the tree. This pass finished the gaps: city bounding that does not force every city into the Karachi box, duplicate suppression that does not use the matching engine's first-word rule, a circuit breaker, Urdu labels, pickup-point coordinates, and the actual connection from the search box to the route-planner map.

### Provider decision

| Provider | Role | Why |
|---|---|---|
| **Verified `places` catalogue** | First | Stable id and coordinates. Members only see active `desk_verified` / `field_verified` rows (M3). |
| **Photon** (`GEOCODING_PROVIDER=photon`) | Autocomplete and reverse fallback | Built for search-as-you-type. Self-host for production. |
| **Nominatim** (`GEOCODING_PROVIDER=nominatim`) | Reverse only | Its public usage policy forbids autocomplete and caps the whole application at 1 request/second. `supportsAutocomplete` is always false, including for a self-hosted instance, and `suggest()` throws before any HTTP call. |
| **`none` (default)** | Catalogue + manual pin | The API boots and searches with no external geocoder. The app does not depend on a public endpoint. |

Unknown `GEOCODING_PROVIDER` values and a malformed `GEOCODING_BASE_URL` fall back to `none`. The API does not fail to start.

The public hosts are development-only:

- `photon.komoot.io` is throttled in-process to at least 250 ms between requests. Komoot's own README allows only "reasonable" use and gives no SLA.
- `nominatim.openstreetmap.org` is throttled to at least 1 second. It is never used for typeahead.

No provider base URL, user-agent, or other credential is returned to the browser. The browser only calls `/v1/geocoding/*` on our API.

### API

Authenticated (global `AuthGuard`), same as the rest of the member API.

| Endpoint | Purpose | Limit |
|---|---|---|
| `GET /v1/geocoding/search?q&city&nearLat&nearLng&radiusM&limit` | Catalogue hits first, then the external provider fills the remaining slots | 120 requests / minute / account. `q` 2–80 characters. `limit` 1–20 (default 8). |
| `GET /v1/geocoding/reverse?lat&lng&city` | Label for a manually dropped pin | 30 requests / minute / account. |

Search order:

1. `PlacesService.search` (verified places only). A place with `pickupLat`/`pickupLng` returns that gate, not the centroid. An Urdu query prefers `nameUr` when the row has one.
2. If the provider supports autocomplete and the catalogue did not fill `limit`, Photon (or whichever provider is configured) is queried inside the city envelope.

A geocoder row is dropped when:

- it is outside the city envelope (Karachi's box when `city=karachi`; the Pakistan box when that city has no envelope yet — it is **not** clipped to Karachi);
- it is within 40 m of a kept row, or within 120 m with an overlapping name;
- its coordinates are not a real lat/lng (including 0,0).

Reverse order:

1. Invalid coordinates → 400 `INVALID_COORDINATES`. The pin's own coordinates are never replaced.
2. Nearest verified place within **300 m** → `Near {name}` (the "Near" prefix is omitted under 20 m).
3. Else the provider. A hit more than 2 km from the pin is discarded.
4. Else `{ source: "none", address: null }` and the UI shows the raw coordinates. Provider errors do not become 500s.

Responses include an `attribution` string when any catalogue or OSM-backed row is present. `providerDegraded: true` means the external provider failed and the list is catalogue-only.

### Caching, timeout, throttle

| Control | Value | Notes |
|---|---|---|
| `GEOCODING_TIMEOUT_MS` | default **1500** | Abort on the upstream fetch. |
| `GEOCODING_CACHE_TTL_MS` | default **24 h** | In-memory only, this API process. Search cache 500 entries, reverse cache 2,000. |
| Cache key | provider + city + lowercased query, or provider + coordinates rounded to 5 dp | No account id. Queries and coordinates are not written to logs. |
| Circuit breaker | 3 consecutive failures, then skip the provider for 30 s | A dead host cannot add 1.5 s to every keystroke. Cached hits are still served. A later success closes the circuit. |
| Account rate limit | 120/min search, 30/min reverse | Existing `assertRateLimit`. Over-limit is 400 `RATE_LIMITED`, matching `/v1/places/search`. |
| Provider interval | Photon self-hosted 100 ms; public Photon 250 ms; Nominatim public 1 s | Whole-process queue, so concurrent members still share the provider's budget. |

A provider failure is logged as a kind (`timeout`, `http`, `network`, `unsupported`, `circuit`) and the provider name. The message does not include the query, the coordinates, or the request URL.

### Environment (API only — not production)

Set in `services/api/.env.example`. Not added to `deploy/.env.production.example`, Docker build args, or compose.

| Variable | Default | Values |
|---|---|---|
| `GEOCODING_PROVIDER` | `none` | `none` \| `photon` \| `nominatim` |
| `GEOCODING_BASE_URL` | empty | Self-hosted Photon, e.g. `http://geo.internal:2322`. Empty forces `none`. |
| `GEOCODING_TIMEOUT_MS` | `1500` | |
| `GEOCODING_CACHE_TTL_MS` | `86400000` | |
| `GEOCODING_USER_AGENT` | `CommuCircle/1.0 (+https://commucircle.com)` | Required by Nominatim's policy. Also sent to Photon. No member identity. |

Unset `GEOCODING_BASE_URL` (or set `GEOCODING_PROVIDER=none`) to turn the external geocoder off. Rollback of M4's UI is to stop calling the new endpoints; the catalogue and the old province/city/area cascade are still there.

### Frontend and map

`LocationAutocomplete` (`apps/web/src/features/places/location-autocomplete.tsx`) is a combobox: 250 ms debounce, minimum 2 characters, loading spinner, empty state, keyboard (ArrowUp/Down, Home, End, Enter, Escape), `aria-activedescendant`, `dir="auto"` for Urdu and English, a clear control, a "Verified" mark on catalogue rows, the attribution line, and a "pin the exact spot" action.

Recent selections are stored in `localStorage` under `commucircle:recent-locations:{scope}` (home and destination are separate). They never go to the server and are not a shared location history.

The route planner's existing `AreaLocationPicker` now leads with that search box. Choosing a row calls the same `onPlace` path as before, so both the Google and MapLibre route maps move with their existing `fitBounds`. The province → city → area cascade and the landmark field are still there (removing the synthetic `landmarkOffset` path is M6).

A map tap (or "pin the exact spot", which opens the map and arms pick mode) creates a manual candidate at the **clicked** coordinates, then asks `/v1/geocoding/reverse`. If a label comes back, only the address is updated, and only if that pin is still the selected point. A newer tap aborts the previous reverse request. Dragging an existing marker is unchanged and does not call the geocoder.

### Tests

| Check | Result |
|---|---|
| `node --require ts-node/register/transpile-only --test services/api/test/geocoding.test.ts` | **36/36 pass** |
| `pnpm --filter web test` | **27/27 pass** (polyline 6, location search/candidate/keyboard/debounce/cancel 21) |
| `pnpm --filter web typecheck` | **PASS** |
| API `tsc --noEmit` | Only the **pre-existing** missing `uploads` module (see M3). No M4 errors. |
| ESLint on the new place files and `route-planner-page.tsx` | **0 problems** |
| ESLint on `area-location-picker.tsx` | **2 pre-existing errors**, line-shifted by the new search box: `setState` inside the city-sync effect, and the function named `useCurrentLocation` tripping `rules-of-hooks`. Neither was introduced by M4's logic. |

Covered by those tests: catalogue-before-geocoder, external fallback, catalogue and geocoder duplicate suppression, out-of-city hits dropped, Urdu name preference and Urdu query passthrough, pickup coordinates, invalid coordinates, provider timeout, provider down, circuit open, reverse from a nearby place, reverse from the provider, reverse failure, a far reverse hit ignored, Nominatim `suggest()` never calls the network, Photon bbox and `lang`, public Photon throttle, debounce, search abort, keyboard indexes, and a map pin keeping its coordinates when a label arrives.

**Not verified in a browser.** The route planner needs a signed-in session and a running API. Same constraint as M2 and M3. The map move itself is the existing `fitBounds` on draft coordinates; the new code only supplies those coordinates.

### Known limitations

1. **Default is catalogue-only.** Until a self-hosted Photon is deployed and `GEOCODING_BASE_URL` is set, addresses that are not in the Karachi catalogue resolve by manual pin. The synthetic landmark offset was removed in M6.
2. **Only Karachi has a city envelope.** Other city ids are biased to Pakistan, not to that city. Lahore does not get a tight box until `CITY_BOUNDS` gains one.
3. **Cache and circuit breaker are per process**, not shared across API instances.
4. **No geo VPS and no Photon container** in this milestone. Standing one up is deploy work and was left alone.
5. **Nominatim is not an autocomplete provider**, by policy, even self-hosted. Use Photon for typeahead.
6. The province → city → area cascade is still there beside search. M6 removed the fake coordinate offset; a typed landmark is now a note on the confirmed pin.

### Remaining work for M5

Done. See **M5 — Open-source routing engine** below. The route builder is M6.

---

## M5 — Open-source routing engine

Implemented 2026-11-11. Not deployed. Not committed. Production env files and `deploy/docker-compose.prod.yml` were not changed. The additive migration was written and **not applied**.

### Engine choice

**Primary engine: self-hosted OSRM, car profile, MLD algorithm, OSRM precision-5 polyline.**

OSRM, Valhalla and GraphHopper all route on the same OpenStreetMap roads, so Karachi coverage is a property of the Pakistan extract, not of the engine. The choice is the fit with the route rows this app already stores.

| | OSRM | Valhalla | GraphHopper |
|---|---|---|---|
| Karachi roads | Geofabrik Pakistan extract | Same OSM extract | Same OSM extract |
| Geometry this app can store | `geometries=polyline` is precision 5, the format already in `DailyRoute.encodedPolyline` | Default polyline is precision 6 and would not decode in the current maps | Precision 5 is available, but it is not the default the rest of the stack speaks |
| Multi-stop | `/route/v1/driving` with `;` waypoints and one leg per gap | Supported, heavier request model | Supported |
| Detour / alternatives | `alternatives=true`, capped at 2 extras in our response | Supported | Supported |
| Distance and ETA | Metres and seconds, free-flow. No live traffic. | Free-flow unless a traffic feed is added | Free-flow unless a traffic feed is added |
| Resources (Pakistan car graph) | About 2 GB disk, about 1 GB RAM to serve, about 4 GB RAM while extracting | Larger graph and more RAM | JVM service, more ops surface |
| Deploy | One pinned image, three build commands | More services and config | JVM plus a graph build |
| Licence | BSD-2-Clause, fine for commercial use | MIT-style, fine for commercial use | Apache-2.0, fine for commercial use |
| Maintenance | Stable HTTP API, image pinned to v5.27.1 | Active, but a second geometry dialect | Active, heavier to operate beside NestJS |

Valhalla stays the later option if we need elevation, isochrones or a different costing model. GraphHopper is a reasonable engine and was not rejected for being worse at roads. It was rejected because running a JVM graph service, and translating its default geometry, is extra machinery for the same OSM answer. Open source on its own was not the reason.

The public demo at `router.project-osrm.org` is non-commercial and rate-limited. The factory refuses that host and leaves routing disabled. It is not a production backend.

### What was implemented

- `POST /v1/routing/route` (the plan's `/v1/geo/route`). Auth and 60 requests per account per minute. Body is points only. Client distance is not accepted.
- `RoutingProvider` with `OsrmProvider` and a null provider. Default `ROUTING_PROVIDER=none`.
- Normalised response: status `ok` | `no_route` | `unavailable`, precision-5 polyline, metres, seconds, kilometres, minutes, legs, snapped points, up to two alternatives, `source`, `dataVersion`, `trafficAware: false`.
- Validation: 2–12 points, Pakistan box, reject 0,0, collapse consecutive points under 15 m. Codes: `NOT_ENOUGH_POINTS`, `TOO_MANY_WAYPOINTS`, `INVALID_COORDINATES`, `OUTSIDE_SERVICE_AREA`.
- Timeout default 2 s. Circuit opens after 3 failures for 30 s. In-process cache, default 24 h, key is a hash of the profile, data version and coordinates rounded to 5 decimal places. `unavailable` is not cached. `ok` and `no_route` are.
- Upstream OSRM is throttled to one call per 50 ms inside the process.
- Engine down, timeout, or a disabled engine: straight guide, `source: straight_line`, distance and duration **null**. No invented ETA. `no_route` stores a null polyline so the map does not pretend a missing road exists.
- Saving a daily route computes geometry on the server and ignores the client's polyline and distance. More than 12 points, or any routing throw, still saves: the row gets a straight guide and null distance. Stops are not moved to snapped coordinates. Seats, schedule, pricing and matching are unchanged. `commute-pricing.ts` was not edited.
- Additive columns `geometry_source` and `geometry_data_version`. Migration `services/api/prisma/migrations/20261111180000_route_geometry_source/migration.sql`. Existing rows stay null.
- Health: `components.routing` is `disabled`, `ok` or `unavailable`. The API's own status stays `ok`. The ping is OSRM `/nearest` at a fixed Karachi centre, cached 30 s, and it is not a member location.
- Planner calls the route API 400 ms after coordinates settle, aborts the previous call, and does not refetch because an address string changed. The header shows calculating, updating, the free-flow summary, "Approximate path", "No road route", or "Couldn't calculate the route". MapLibre and the Google fallback draw `encodedPolyline` when it decodes, otherwise the waypoint list, dashed when the line is a guide. They no longer overwrite the draft with a straight encoding.
- `deploy/geo/docker-compose.geo.yml` and `deploy/geo/build-osrm.sh` prepare a Pakistan car graph. They are not wired into the production compose. The pbf was not downloaded here.

### Contract

`POST /v1/routing/route`

```json
{ "points": [{ "lat": 24.9435, "lng": 67.2098 }, { "lat": 24.8489, "lng": 67.0011 }], "alternatives": false }
```

`alternatives` is optional. The planner does not ask for them and does not offer a route picker.

On save, `DailyRoute.encodedPolyline`, `distanceMeters`, `durationSeconds`, `geometrySource` and `geometryDataVersion` come from `geometryColumns()`. Discovery still only echoes the stored polyline and distance. It does not call the engine.

### Infrastructure

| Item | Value |
|---|---|
| Image | `osrm/osrm-backend:v5.27.1` |
| Data | Geofabrik `asia/pakistan-latest.osm.pbf` |
| Profile | `/opt/car.lua`, MLD (`osrm-extract`, `osrm-partition`, `osrm-customize`) |
| Disk | about 2 GB |
| RAM | about 1 GB serving, about 4 GB during extract |
| Access | Lab bind `127.0.0.1:5000`. Production: private network, no public port. API uses `ROUTING_BASE_URL`. |
| Health | Container wget of `/nearest` (confirm `wget` is in the image when the graph is first built). API reports the component separately. |
| Updates | Re-run `deploy/geo/build-osrm.sh`, set `ROUTING_DATA_VERSION` from `data/DATA_VERSION`, restart API and OSRM. |

Env, in `services/api/.env.example` only: `ROUTING_PROVIDER`, `ROUTING_BASE_URL`, `ROUTING_TIMEOUT_MS`, `ROUTING_CACHE_TTL_MS`, `ROUTING_DATA_VERSION`, `ROUTING_USER_AGENT`.

### Tests

| Check | Result |
|---|---|
| `node --require ts-node/register/transpile-only --test services/api/test/routing.test.ts` | **24/24 pass** |
| `pnpm --filter web test` | **32/32 pass** (polyline 7, location search 21, route labels 4) |
| `pnpm --filter web typecheck` | **PASS** |
| API `tsc --noEmit` | Only the **pre-existing** missing `uploads` module (see M3). No M5 errors. |

Covered: Karachi origin/destination with road distance above the straight-line length, multi-waypoint legs, Google's precision-5 reference polyline and a stored straight path, invalid coordinates, null island, outside Pakistan, too many points, collapsed duplicates, no road, timeout, engine unreachable, circuit open after 3 failures, cache hit, disabled engine, public demo refused, OSRM URL in longitude,latitude order with `geometries=polyline`, stored columns ignoring a caller-supplied distance, pill text, and the map's fallback when a stored polyline is missing or broken.

There is no OSRM process on this machine. The adapter was tested against a mock of the OSRM JSON, not against a Pakistan graph. A real Karachi route, the container health check, and RAM during extract still need a staging machine with the extract built. The public demo was not called.

**Not verified in a browser.** The planner needs a signed-in session and a running API. The map change is that both renderers read `draft.encodedPolyline` and stop writing a straight line back into the draft.

### Known limitations

1. **Default is a straight guide with no ETA.** Until `ROUTING_PROVIDER=osrm` and `ROUTING_BASE_URL` point at the self-hosted engine, saves store `straight_line` and null distance.
2. **No live traffic.** Durations are free-flow and the UI says "no live traffic". Nothing in this milestone integrates a traffic feed.
3. **OSM coverage in Karachi has gaps** (lanes, new links, gated roads). A missing connection comes back as `no_route`, not as a guessed road.
4. **Cache and circuit breaker are per process.**
5. **More than 12 points** is rejected by the route API. A daily route may still have 20 stops; saving one longer than 12 points stores a straight guide instead of failing the save.
6. **`geometrySource` null** means the row was saved before this column existed. The planner treats that line as data to redraw, then replaces it when a calculation returns.
7. The migration is not applied. `prisma generate` was run so the client types include the columns. Do not treat that as a deployed schema.

### Remaining work for M6

Done. See **M6 — Multi-stop route builder** below. Rider segment view (M7) is not started.

---

## M6 — Multi-stop route builder

Implemented 2026-11-11. Not deployed. Not committed. The role names in the app stay Driver and Rider. Booking, seat inventory, fare calculation and pricing were not changed. `commute-pricing.ts` was not edited.

The builder is the driver’s own trip. Stops are places along a journey they are already making.

### What the driver can do

Start and end come from search, the area list, current location, or a tap on the map. Intermediate stops can be added, selected, replaced, reordered and removed. Reorder is the up/down buttons (keyboard) and a drag handle. A pickup cannot be moved below a drop-off. Each stop keeps its client id until save, when the server writes `sequence` from that order.

A typed gate or shop is a note on the pin the driver confirmed. It does not shift the coordinate. Dragging a marker, or the centre-pin adjust sheet, is the way to move the pin. The road route is recalculated from the M5 API only after the coordinates settle (the existing 400 ms debounce). Panning during adjust does not send a route request. The sheet shows the same loading, distance, duration and failure labels as the map header.

Saving uses the existing daily-route create and update APIs. The server still computes geometry and ignores a client distance. Schedule and seat fields are unchanged.

### Validation

| Rule | Where |
|---|---|
| Start and end required | Existing save check |
| At most 20 intermediate stops | Client builder and the existing DTO |
| Pickup before drop-off | `prepareRouteStops`, same rule as before |
| Same pin twice (5 decimal places, about a metre) | Server, code `DUPLICATE_STOP`. A nearby different gate still saves, so an older route can be edited |
| A new stop within 40 m of one already on the draft | Client only, so a double tap does not create two stops |
| Road geometry | Still M5. More than 12 points total stores a straight guide and a null distance |

### Notes and the old landmarks

Additive migration `services/api/prisma/migrations/20261111193000_route_stop_notes/migration.sql` adds `daily_routes.home_note`, `daily_routes.dest_note` and `route_stops.note`. It was not applied. `prisma generate` was run.

The seven hardcoded planner pins (Malir gates 4–6, Chase Up, the security-company pin, NIPA, Sea View) are rows in `karachi-places.csv` with `verification=candidate` and `is_active=false`. They are not shown in member search until someone reviews them. The seed file validates (45 rows, 7 inactive candidates). It was not run against a database.

Corridor suggestions project onto the decoded road polyline once, when the first real road geometry arrives, unless the driver has already changed the suggestion checks.

### Tests

| Check | Result |
|---|---|
| Web tests | **38/38 pass** |
| `test/route-stop-rules.test.ts` | **3/3 pass** |
| Places seed file | **45 rows, 7 inactive candidates, file accepted** |
| `pnpm --filter web typecheck` | **PASS** |
| API `tsc --noEmit` | Only the pre-existing missing `uploads` module |

Covered: add, duplicate refusal, the 20-stop cap, reorder that keeps pickups first, replace that keeps the stop id, drag-to-new-coordinates, remove, a bent road closer than the straight line, a note that does not move the pin, a repeated server pin, and a pickup after a drop-off.

**Not verified in a browser.** The planner needs a signed-in session and a running API. The stop rules were exercised as pure functions.

### Known limitations

1. The area cascade is still on the form beside search.
2. The builder blocks a new stop within 40 m. The API blocks only the same pin, so an older route with two close stops can still be saved.
3. Candidate landmarks are invisible in search until they are reviewed and marked active.
4. Both note migrations (this one and M5’s geometry columns) are unapplied.
5. A route with more than 10 intermediate stops still saves, and the road engine falls back to a straight guide. That limit is M5’s 12-point cap, including start and end.

---

## M7 — Circler route discovery map

Implemented 2026-11-11. Not deployed. Not committed. Matching scores, booking acceptance, seat inventory and pricing were not changed. `scoreRouteForRider` was not edited. No routing request is made from discovery.

The screen lists journeys people are already making. A rider picks a published journey and sees the portion between the boarding point and the leaving point.

### What the map shows

- The rider’s own start and destination.
- Each match as a numbered pin. Tapping a pin or a chip only changes `selectedId`.
- The selected journey’s stored line, faded. A straight guide is dashed.
- The boarded portion in terracotta, drawn from vertices already on that stored line.
- Intermediate stops on the selected journey, with their saved names.
- The captain’s start and end as area pins (S and E), about 120–270 m from the saved coordinates. The same route always fuzzes to the same point. Exact stop coordinates stay public.
- A label with the route name. Distance on the portion is shown only when `geometrySource` is `osrm`. The full-trip free-flow duration is shown only when that source also stored a distance and a duration, and the caption says there is no live traffic. A missing line does not invent a road or a time.

The camera fits the selected stored line. The map canvas is created once. Empty results keep the map hidden. If tiles or the provider fail, the list remains.

Place names still come from the M4 search inside the existing area picker, plus the community-area chips.

### Segment gap

Daily routes do not store legs. The portion is the stored polyline sliced between the matched boarding stop and the stop nearest the rider’s destination (or the saved end of the line when that is nearer). Its length is the sum of those stored vertices. It is not a new road calculation and not a detour. A clock time for that portion is not shown. A stop’s own `arrivalTime` is shown when the row has one.

A pending request that boards at the captain’s home returns the area point. After the request is accepted, that pickup coordinate is the saved one. A named stop is exact at every status.

### Matching limitations that remain

Matching is still proximity, schedule and trust. It does not score path overlap or detour minutes. Seat count is still the whole route. The stored polyline still passes through the saved start and end, so the line itself is more precise than the S and E pins. Rows with a null `geometrySource` are drawn as a guide with no measured distance.

### Tests

| Check | Result |
|---|---|
| Web tests | **43/43 pass** (5 new segment cases) |
| `test/route-preview.test.ts` | **3/3 pass** (area offset, alight stop, private end) |
| `pnpm --filter web typecheck` | **PASS** |
| API `tsc --noEmit` | Only the pre-existing missing `uploads` module |

**Not verified in a browser.** Discovery needs a signed-in rider and a running API. The slice, the caption, and the area offset were exercised as pure functions.

---

## M8 — Production hardening and Google retirement readiness

Implemented 2026-11-11. Not deployed. Not committed. Google Maps code and the Google key slot were kept. No production secret was written. No migration was applied.

The Docker public-path bug is fixed and was reproduced on the local standalone `server.js` (see the M2 note above). `GET /v1/health` now reports `components.geocoding` as well as `components.routing`. Both stay `disabled` when the provider is `none`, and the API status stays `ok`. MapLibre gives up if the style has not loaded within 12 seconds. The worker file is cached as immutable because its URL includes the MapLibre version.

Build args for `NEXT_PUBLIC_MAP_PROVIDER`, `NEXT_PUBLIC_MAP_STYLE_URL` and `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` default to Google, the OpenFreeMap positron style, and an empty key. A rebuild is required to change them. The default does not switch production to MapLibre.

The recommendation is to **keep Google Maps** until the unverified list in `Docs/COMMUCIRCLE_GOOGLE_MAPS_RETIREMENT_ASSESSMENT.md` is closed. Operations and the hosting choice are in the readiness doc and the runbook.

### Tests

| Check | Result |
|---|---|
| Standalone server, public copied to `/app/public` | Worker and landing image **404** |
| Standalone server, public copied to `/app/apps/web/public` | Worker **200** (518,806 bytes), landing image **200** |
| `test/geocoding-health.test.ts` plus `test/geocoding.test.ts` | **38/38 pass** |
| `pnpm --filter web typecheck` | **PASS** |

A production image was not built. The live site was not deployed to and was not opened. Signed-in route editing and discovery were not repeated in a browser.
