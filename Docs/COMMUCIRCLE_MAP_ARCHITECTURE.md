# CommuCircle — Map Architecture

**Status**: M1–M3 approved. **M4 through M8 are implemented and not deployed.** Sections 1–5 are the original target. Sections 6–9 are the built map behaviour. Production hosting, the Docker public-path fix, and the Google rollback decision are in `Docs/COMMUCIRCLE_MAP_PRODUCTION_READINESS.md`, `Docs/COMMUCIRCLE_MAP_OPERATIONS_RUNBOOK.md` and `Docs/COMMUCIRCLE_GOOGLE_MAPS_RETIREMENT_ASSESSMENT.md`.
**Terminology**: The code uses **Driver / Rider**. "Captain / Circler" appear below only as product-language aliases (Captain = Driver, Circler = Rider), per `Docs/PRODUCT_DISCOVERY.md`. No rename is part of this plan.

---


## 1. Current state — verified audit of the codebase

### 1.1 Provider and dependencies

| Item | Location | Fact |
|---|---|---|
| Map SDK | `apps/web/package.json` | `@vis.gl/react-google-maps ^1.9.0`, `@types/google.maps ^3.65.4` |
| Provider | `apps/web/src/features/routes/map/google-maps-provider.tsx` | `APIProvider` with libraries `["places","geometry"]` by default. Discovery passes `["geometry"]`. Renders children **without** a provider when the key is empty. `MapsMissingState` shows "Configure Google Maps". |
| Namespace helper | `features/routes/map/google-maps.ts` | `getMaps()` reads `window.google.maps` |
| Env | `apps/web/src/lib/env.ts` | `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (optional, default ""). There are **no** map env vars in `services/api/.env.example` or `deploy/.env.production.example`. |
| Prod build | `deploy/Dockerfile` (`web-build` stage), `deploy/docker-compose.prod.yml`, `.dockerignore` | `.env*` files are excluded from the build context and **no `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` build ARG exists**. Next.js inlines `NEXT_PUBLIC_*` at build time. **INFERENCE: production maps on commucircle.com render the "Configure Google Maps" empty state**, unless the key is injected some other way not visible in the repo. Please confirm on the live site. |
| Backend | `services/api` | **No map-provider calls at all**: no geocoding, no routing. The only Google library there is `google-auth-library` for sign-in. |

### 1.2 Map components (all Google-bound)

| Component | File | Uses |
|---|---|---|
| Route planner map | `features/routes/map/route-map.tsx` | `Map`, legacy `google.maps.Marker` (draggable, label H / 1..n / D / W), `Circle` (radius), **`TrafficLayer` (on by default)**, `Polyline` |
| Map controls | `features/routes/map/map-controls.tsx` | zoom ±, geolocate (adds a new "You are here" marker on **every** click and never removes it, a small leak) |
| Place search | `features/routes/map/place-search.tsx` | Legacy `places.Autocomplete`, restricted to `country: "pk"`. **Not imported anywhere: dead code.** |
| Discovery map | `features/discovery/discovery-map.tsx` | Markers + straight/encoded polylines |
| Driver dashboard map | `features/driver-dashboard/dashboard-map.tsx` | Straight-path fallback |
| Rider dashboard map | `features/rider-dashboard/rider-dashboard-map.tsx` | Markers + polyline |
| Onboarding corridor map | `features/onboarding/corridor-map.tsx` | Markers + straight polylines |
| Pages wrapping a provider | `route-planner-page.tsx`, `discovery-page.tsx`, `driver-dashboard-page.tsx`, `corridor-map.tsx` | — |

### 1.3 Search, routing and geometry

- **Location search actually used**: `features/routes/map/area-location-picker.tsx` is a Province → City → Area `<select>` cascade plus a free-text "landmark" box. It is driven by the static catalogue `features/onboarding/pakistan-geo.ts` and `landmark-resolve.ts`. "Use current location" uses `navigator.geolocation` plus `nearestCity()` (haversine to city centres). There is no reverse geocoding.
- **Routing**: **none.** `route-map.tsx › DirectionsLayer` draws a **straight polyline** home → stops → destination and encodes it with `maps.geometry.encoding.encodePath`. It always reports `distanceMeters: null` and `durationSeconds: null`. A comment says this deliberately avoids Directions billing. Every other map does the same.
- **Corridor stop suggestions**: `features/routes/suggest-corridor-stops.ts` projects catalogue areas onto the **straight segment** home→destination (`projectOnSegment`) and picks pickups and drop-offs by progress. The logic is sound, but it runs on synthetic coordinates and straight-line geometry.
- **Distances used by product logic**: fares use `lib/commute-pricing.ts › haversineKm × ROAD_FACTOR`. Matching uses `services/api/src/discovery/geo.ts › haversineMeters` against stops and anchors (`matching-engine.ts`). **No route geometry is used server-side.** `encodedPolyline` is stored and echoed only.

### 1.4 Data model (Prisma, `services/api/prisma/schema.prisma`)

- `DailyRoute`: home/dest `Address/Lat/Lng/PlaceId/ArrivalTime/RadiusMeters`, `encodedPolyline Text?`, `distanceMeters Int?`, `durationSeconds Int?`, `seatsAvailable`, schedule fields.
- `RouteStop`: `kind (pickup|dropoff)`, `sequence`, `address`, `lat`, `lng`, `placeId?`, `radiusMeters (200)`, `arrivalTime?`, `optional`. Index `(dailyRouteId, sequence)`.
- `CommunityArea`: slug, name, city, lat/lng, `useCount`, fed from saved routes by `community-areas.service.ts` (lat/lng **overwritten on each upsert**).
- Postgres, with no PostGIS or pg_trgm in use.

### 1.5 Stop editing UX (already present)

`features/routes/map/stop-list.tsx` already supports **reorder (ChevronUp/Down buttons)**, **remove (Trash)**, an **optional** toggle and per-stop fields. Markers in `route-map.tsx` are **draggable** (`onStopMove` / `onHomeMove` / `onDestinationMove`). Map-click "pick mode" adds home, destination, pickup or drop-off.

### 1.6 Current limitations (summary)

1. Straight-line "routes": no road geometry, distance or ETA.
2. Mostly synthetic coordinates in the location catalogue (57% of Karachi areas), plus hash-offset "exact landmarks".
3. Dead Google Places code, while the Places library is still loaded on several screens.
4. Production build probably lacks the map key (inference).
5. Deprecated `google.maps.Marker` (Google recommends `AdvancedMarkerElement`), which is moot if we migrate.
6. No server-side geo service, cache or rate limit for map lookups.

---

## 2. Target architecture

```text
 Browser (apps/web)                         API (services/api, NestJS)                 Geo box (separate VPS)
 ───────────────────                         ──────────────────────────                 ──────────────────────
 MapLibre GL JS ──tiles/style──► OpenFreeMap (public, free, commercial OK)
      │                         (later: self-hosted Pakistan PMTiles on host nginx)
      │
 MapView / RouteLayer / StopMarkers
      │  (no third-party key in the browser)
      ▼
 /api/v1/geo/places/search ─────► GeoModule ── 1. Place catalogue (Postgres, pg_trgm) ──► (local)
 /api/v1/geo/reverse         ───►   │       └─ 2. Photon (self-hosted) ─────────────────► photon:2322
 /api/v1/geo/route           ───►   ├─ RoutingService ─────────────────────────────────► osrm:5000 (car, MLD)
                                    ├─ LRU + Postgres cache (route hash → polyline/dist/dur)
                                    └─ rate limit (existing common/simple-rate-limit.ts)
```

### 2.1 Decisions

| Layer | Choice | Why |
|---|---|---|
| Renderer | **MapLibre GL JS** (direct, wrapped in our own thin React components; `react-map-gl/maplibre` is acceptable) | BSD-3, no key, vector, WebGL, good on mid-range phones. Pin an exact version at install time. |
| Tiles | **OpenFreeMap** "Positron" or "Liberty" style (calm, warm-neutral, fits D5) behind `NEXT_PUBLIC_MAP_STYLE_URL` | Free, unlimited, commercial use allowed, no key. Switchable by env with no code change. |
| Tile fallback (M8) | Self-hosted **Pakistan PMTiles** via host nginx | Removes the third-party runtime dependency. |
| Geocoding / search | **Own catalogue first**, then **self-hosted Photon** (Pakistan) | Verified Karachi places rank first. Photon supports search-as-you-type, which Nominatim's public server forbids. |
| Reverse geocode | Nearest verified Place within 300 m → "Near Nipa Chowrangi"; else Photon reverse → road/area name | Bykea-style landmark-relative labels. |
| Routing | **Self-hosted OSRM**, car profile, MLD | Commercial use requires self-hosting. N-waypoint routes. Returns polyline precision 5, the same format as the existing column. |
| Alternative | Valhalla, documented, not deployed | If time-dependent costing or isochrones are needed later. |
| Traffic | **Dropped** (OSRM is free-flow); durations labelled "typical, without traffic" | The only regression vs Google; needs product owner sign-off. |
| Browser → services | **Always via our API** (no direct browser → Photon/OSRM) | One origin, caching, rate limiting, no exposure of the geo box, privacy (no third party sees member locations). |
| Attribution | "© OpenStreetMap contributors · © OpenMapTiles" (and OpenFreeMap) bottom-right, never hidden | ODbL / CC-BY obligations. |

### 2.2 Provider abstraction (front end)

A tiny internal interface keeps future swaps cheap. Proposed new files:

```text
apps/web/src/features/map/
  map-config.ts          // reads NEXT_PUBLIC_MAP_STYLE_URL, attribution, default centre (Karachi 24.8607, 67.0011)
  map-view.tsx           // <MapView> wraps maplibregl.Map; exposes onClick, fitBounds, controls
  layers/route-line.tsx  // GeoJSON LineString from encoded polyline
  layers/stop-markers.tsx// numbered, draggable markers + radius circles (turf-free: circle polygon helper)
  controls.tsx           // zoom, locate-me (single reusable marker), attribution
  geo-api.ts             // client for /v1/geo/* (TanStack Query)
  polyline.ts            // encode/decode precision 5 (a small, dependency-free implementation)
```

Existing component **props stay the same** (`RouteMap`'s `draft`, `onGeometry`, `pickMode`, `onMapPick`, `onStopMove` …), so `route-planner-page.tsx` changes minimally.

### 2.3 API (back end) — new `GeoModule`

```text
services/api/src/geo/
  geo.module.ts
  geo.controller.ts        // GET /v1/geo/places/search, GET /v1/geo/reverse, POST /v1/geo/route
  places.service.ts        // Prisma Place queries (pg_trgm), ranking
  photon.client.ts         // fetch with timeout 1.5 s, circuit breaker → catalogue-only fallback
  osrm.client.ts           // /route/v1/driving/{lng,lat;...}?overview=full&geometries=polyline&steps=false
  route-cache.ts           // key = sha1(rounded coords 5dp + profile + osrmDataVersion)
  geo.dto.ts               // class-validator DTOs; max 12 waypoints; Pakistan bbox check
```

The existing `services/api/src/geo/pakistan-place-resolve.ts` and `pakistan-locations.json` remain until M3 replaces their callers.

**Route endpoint contract**:

```jsonc
POST /v1/geo/route
{ "points": [{ "lat": 24.94, "lng": 67.12 }, …], "profile": "car" }
→ 200
{ "encodedPolyline": "…", "distanceMeters": 18450, "durationSeconds": 2100,
  "legs": [{ "distanceMeters": 5200, "durationSeconds": 610 }, …],
  "snapped": [{ "lat": …, "lng": …, "distanceFromInputMeters": 14 }, …],
  "source": "osrm", "dataVersion": "pk-2026-11-09", "trafficAware": false }
```

`legs[]` matters for CommuCircle: each leg is one stop-to-stop **segment**. That gives per-segment distance/ETA for Circler segment selection, without touching seat inventory.

### 2.4 Persistence

- Keep `DailyRoute.encodedPolyline/distanceMeters/durationSeconds` and fill them with real OSRM output.
- Add `DailyRoute.geometrySource String? ("straight_line" | "osrm")` and `geometryDataVersion String?`, so old straight-line rows are identifiable and can be lazily recomputed.
- **Fares are not re-wired** in this plan (rule: no pricing changes). `commute-pricing.ts` keeps its haversine formula until a separate, approved pricing change.

---

## 3. CommuCircle-specific experience

CommuCircle is **scheduled community carpooling**. The Captain is already making the trip, and Circlers join a *segment* of it. The map therefore optimises for **planning once, reusing daily**, not for dispatching a car in two minutes.

### 3.1 Captain route creation (Driver)

1. **Start** and **Destination** fields. Focus shows zero-query suggestions: *your saved points → verified popular places nearby → "Use current location" → "Pick on map"*.
2. Typing gives catalogue + Photon results in rich rows (name, category chip, area, distance). Verified places show a small "Verified place" mark.
3. Choosing a result drops a pin. For a Place with `pickupLat/Lng`, the pin snaps to the **recommended gate** and shows its `pickupNote`.
4. **Manual adjust**: drag the pin, or move the map under a fixed centre pin. The label comes from reverse geocoding when the driver confirms. An optional free-text note is stored as text and is not converted into a coordinate.
5. The road route draws as soon as both ends exist, with distance and "≈ 38 min typical (no live traffic)".
6. **Stops**: "Add stop" (search or tap on map), reorder (existing up/down buttons; drag handle is a later enhancement), remove, optional toggle. Each change re-requests `/v1/geo/route` (debounced 400 ms), and the route and per-leg times update.
7. **Suggested corridor stops**: the existing `suggestCorridorStops` is reused, but it projects **verified Places onto the real polyline** instead of the straight segment.
8. Save → persists stops (with `placeRefId` where applicable), polyline, distance, duration and `geometrySource: "osrm"`.

### 3.2 Circler route discovery (Rider)

Target sketch. The built behaviour is section 9. Daily routes do not store `legs[]`, so a portion has no clock time of its own.

1. The Rider searches their home/pickup and destination (same search component).
2. Discovery shows **matching route corridors** as lines (the Captain's polyline, faded), with the boarding stop and the leaving stop emphasised, plus the existing walk minutes.
3. Tapping a route highlights the **portion of the stored line** between those points. A measured distance is shown only for an OSRM line.
4. Privacy: Captain home/destination are shown as **area-level** points (about 120–270 m, stable per route) until a request is accepted. Exact stops are public by design.
5. Selecting the route feeds the existing ride-request flow. **No seat-inventory or booking changes.**

### 3.3 Map styling (constitution D5/D8)

Warm-neutral basemap, brand teal (`#0F5C4C`) route line, terracotta pickup markers, ≥48 px touch targets on markers and controls, calm motion (`fitBounds` animated ≤300 ms, disabled under `prefers-reduced-motion`), and a text-list alternative to every map (WCAG: the stop list is the accessible equivalent of the map).

---

## 4. Security and privacy

- No third-party key in the browser after migration (Google key removed).
- The geo box is reachable only from the API host (private network or firewall allowlist).
- Route and search endpoints require auth (`common/auth.guard.ts`) and are rate-limited per account.
- Do not log raw coordinates with account IDs beyond need (constitution E2). Cache keys are hashes.
- Member locations are never sent to Google, Yango, Bykea or any ad network. Self-hosting makes "we never sell location history" (constitution, NEVER #5) technically true by construction.

---

## 5. Final recommendation

**Stack**: MapLibre GL JS + OpenFreeMap vector tiles (later self-hosted Pakistan PMTiles) + CommuCircle's verified Karachi Place catalogue in Postgres + self-hosted Photon + self-hosted OSRM. All map lookups go through the NestJS API.

**Why it beats Google for *our* requirements**:

- Today we pay nothing to Google only because we use almost nothing: straight lines, no routing, no search. Real road routing and autocomplete on Google bill per request after 10k/month per SKU.
- Google's terms limit caching and building our own place database from its data. The verified catalogue *is* our product moat for Karachi gates and chowrangis.
- Self-hosting keeps member locations inside our own infrastructure. This is a trust and privacy win that matches the constitution.
- OSRM's N-waypoint `legs[]` gives the per-segment distance and ETA that Circler segment selection needs.

**Free**:

- MapLibre, OSM data, OSRM, Photon and Valhalla software (open licences)
- OpenFreeMap public tiles (unlimited, commercial use allowed, no SLA)
- `pg_trgm` in our existing Postgres
- Geofabrik Pakistan extracts

**Still costs money**:

- A separate geo VPS (~US$15–40/month, estimate)
- Engineering time for M1–M8
- **Ongoing human time for place verification** (field GPS, reviews)
- Ops time for monthly OSRM/Photon data rebuilds and monitoring
- Optional OpenFreeMap donations or self-hosted tile bandwidth
- Any future live-traffic data (OSRM has none)

**Infrastructure**:

- Existing: shared VPS with host nginx, Postgres, API, web.
- New: one geo VPS running OSRM (car, Pakistan) and Photon (Pakistan), reachable only from the API.
- New: build ARGs for `NEXT_PUBLIC_MAP_*` in the web Docker stage.
- Optional later: Pakistan PMTiles on host nginx.

**Safest migration sequence**:

1. M1: refactor behind an interface with zero behaviour change, removing dead Places code.
2. M2: MapLibre behind `NEXT_PUBLIC_MAP_PROVIDER` on staging, with Google still the default.
3. In parallel: source and verify the Karachi CSV.
4. M3: catalogue search (additive migration).
5. M5 then M4: OSRM routing with straight-line fallback, then Photon.
6. M6 and M7: Driver builder and Rider segment view, each flagged.
7. M8: flip the default to MapLibre, watch for 2 weeks, then remove Google Maps packages and the key.

Every step is independently revertible, and no schema change is destructive.

---

## 6. Geocoding as implemented (M4, 2026-11-11)

This replaces the geocoding half of the diagram in §2 for the current code. Routing (`/v1/geo/route`, OSRM) is still not built. Progress and test results: `Docs/MAP_IMPLEMENTATION_PROGRESS.md`, M4 section.

### 6.1 What calls what

```text
LocationAutocomplete (browser)
  debounce 250 ms, abort the previous reverse lookup
        │
        ▼
GET /v1/geocoding/search ──► GeocodingService
GET /v1/geocoding/reverse ─►    1. PlacesService (verified catalogue, pg_trgm)
                                2. GeocodingProvider (only if configured)
                                      PhotonProvider     autocomplete + reverse
                                      NominatimProvider  reverse only
                                      NullProvider       default, no network
```

M3's `GET /v1/places/search` is unchanged and is what the geocoding service calls internally. The browser does not call Photon or Nominatim.

### 6.2 Selected provider

**Photon for anything the catalogue does not already know. Nominatim is not used for autocomplete.**

The public Nominatim service forbids search-as-you-type and limits the whole application to 1 request per second. The implementation refuses that path in code (`supportsAutocomplete = false`, and `suggest()` throws `unsupported` before `fetch`). A self-hosted Nominatim is still reverse-only; typeahead stays on Photon, which is the component built for it.

Production must point `GEOCODING_BASE_URL` at a **self-hosted** Photon. `photon.komoot.io` is acceptable only for local development, and the client floors it at 250 ms. With the default `GEOCODING_PROVIDER=none` the feature is catalogue search plus a manual map pin, so a missing geo box does not take the API down and a public geocoder is never on the request path.

### 6.3 Behaviour that matters

- Catalogue rows always rank first and keep their `Place.id`. A verified pickup point, when present, is the coordinate that is returned.
- Geocoder rows that sit on the same place (40 m, or 120 m with an overlapping name) are removed. Name overlap is a substring check, not the matching engine's first-word rule, so "National Stadium" and "National Museum" stay distinct.
- `city=karachi` bounds the provider to the Karachi envelope in `place-text.ts`. A city id with no envelope is bounded to Pakistan, not silently to Karachi.
- Reverse geocoding prefers a verified place within 300 m (`Near {name}`), then the provider, and ignores a provider hit more than 2 km from the pin. The pin's coordinates are what get stored.
- Urdu queries are sent through as typed. Catalogue rows prefer `nameUr`. Photon is not forced to `lang=en` for Arabic-script queries.

### 6.4 Caching, limits, failure

| Knob | Setting |
|---|---|
| Timeout | `GEOCODING_TIMEOUT_MS`, default 1.5 s |
| Cache | In-process TTL, `GEOCODING_CACHE_TTL_MS`, default 24 h. Keys are the provider, the city, and the query, or the provider and coordinates rounded to 5 decimal places. No account id. |
| Circuit | After 3 consecutive provider failures, skip it for 30 s. Catalogue results still return, with `providerDegraded: true`. |
| Member rate limit | 120 searches and 30 reverse lookups per account per minute |
| Provider rate | Self-hosted Photon 100 ms between upstream calls; public Photon 250 ms; public Nominatim 1 s |

Logs record the failure kind only. They do not record the query text, the coordinates, or the upstream URL. The browser is not given the provider base URL. Recent selections live in `localStorage` on that device, scoped per field, and are never uploaded.

### 6.5 Map

Choosing a suggestion writes a `PlacePoint` (catalogue ids are stored as `catalog:{id}`) through the existing route-planner `onPlace` path. Both map renderers already frame the draft with `fitBounds`, so the camera moves with the selection. Tapping the map, or "pin the exact spot", creates a manual candidate at the tapped point and then fills the label from `/v1/geocoding/reverse` if one comes back. Marker dragging, corridor suggestions and stop order are the builder in section 8. The line on the map is the routing result from section 7. The area cascade remains. The synthetic landmark offset was removed in section 8.

### 6.6 Configuration

API environment only, documented in `services/api/.env.example`:

`GEOCODING_PROVIDER`, `GEOCODING_BASE_URL`, `GEOCODING_TIMEOUT_MS`, `GEOCODING_CACHE_TTL_MS`, `GEOCODING_USER_AGENT`.

No `NEXT_PUBLIC_` geocoding variable exists, on purpose. Production env files and Docker were not edited in M4.

---

## 7. Routing as implemented (M5, 2026-11-11)

This replaces the routing half of the diagram in §2 for the current code. Progress and test results: `Docs/MAP_IMPLEMENTATION_PROGRESS.md`, M5 section.

### 7.1 Engine

**Self-hosted OSRM, car profile, MLD, precision-5 polyline.** Image pin `osrm/osrm-backend:v5.27.1`. Data source: Geofabrik `asia/pakistan-latest.osm.pbf`, built with `/opt/car.lua`.

Valhalla and GraphHopper route the same OpenStreetMap roads. Valhalla's default polyline is precision 6, which the stored `DailyRoute.encodedPolyline` decoder does not read. GraphHopper can emit precision 5 and is Apache-2.0, and it was set aside because a JVM graph service is more to operate for the same road answer. The licence being open was not the reason OSRM was selected. The public demo `router.project-osrm.org` is refused in the factory. It is not a backend.

There is no traffic feed. Every duration is free-flow. `trafficAware` is always false, and the planner labels it "no live traffic".

### 7.2 What calls what

```text
Route planner (browser)
  debounce 400 ms on coordinates only, abort the previous call
        │
        ▼
POST /v1/routing/route ──► RoutingService
                              1. validate (Pakistan, 2–12 points)
                              2. cache (hash of rounded points + data version)
                              3. OsrmProvider  GET /route/v1/driving/{lng,lat;...}
                                   geometries=polyline, overview=full
                              4. or a straight guide if the engine is off or down
```

The browser never receives `ROUTING_BASE_URL`. Saving a daily route calls the same service and writes `geometryColumns()`. The body's polyline and distance are ignored. Discovery only echoes what was stored. Matching and pricing still use their existing haversine logic and were not changed.

### 7.3 Response

`status` is `ok`, `no_route`, or `unavailable`.

| status | polyline | distance and duration | stored `geometry_source` |
|---|---|---|---|
| `ok` | road, precision 5 | engine metres and seconds | `osrm` |
| `no_route` | null | null | `no_route` |
| `unavailable` | straight guide through the waypoints | null | `straight_line` |

`distanceKm` and `durationMinutes` are display rounding of the same numbers. Legs are one per gap. Snapped points are returned and are not written back onto stops. Alternatives, when requested, are capped at two and are not drawn. The planner does not request them.

### 7.4 Failure, cache, limits

| Knob | Setting |
|---|---|
| Timeout | `ROUTING_TIMEOUT_MS`, default 2 s |
| Cache | In-process, `ROUTING_CACHE_TTL_MS`, default 24 h. Key includes `ROUTING_DATA_VERSION`. `unavailable` is not cached. |
| Circuit | 3 consecutive failures, then 30 s of straight-guide answers |
| Member rate limit | 60 calculations per account per minute |
| Upstream spacing | 50 ms between OSRM calls in this process |
| Waypoint cap | 12 on the HTTP route. A longer daily-route save still succeeds and stores a straight guide. |

Logs record the failure kind only. They do not record coordinates or the upstream URL.

### 7.5 Map

Both the MapLibre planner map and the Google fallback draw the draft polyline when it decodes to at least two points. Otherwise they draw the waypoint list. A guide (`routeApproximate`, or a polyline that did not decode) is dashed. Neither renderer writes geometry back into the draft, so a calculated road is not replaced by a straight encoding on the next render.

### 7.6 Infrastructure and configuration

Lab and geo-VPS files, not referenced by the production compose:

- `deploy/geo/docker-compose.geo.yml` — `127.0.0.1:5000` in the lab. Production should use a private network and publish no public port.
- `deploy/geo/build-osrm.sh` — download the Pakistan extract, extract, partition, customise, write `DATA_VERSION`.

Serving a Pakistan car graph wants about 1 GB RAM and about 2 GB disk. The extract step wants about 4 GB RAM. The container health check uses `wget` against `/nearest` and has not been run here, because the graph was not downloaded.

API environment, in `services/api/.env.example` only: `ROUTING_PROVIDER` (`none` or `osrm`), `ROUTING_BASE_URL`, `ROUTING_TIMEOUT_MS`, `ROUTING_CACHE_TTL_MS`, `ROUTING_DATA_VERSION`, `ROUTING_USER_AGENT`.

`GET /v1/health` adds `components.routing`: `disabled` when no engine is configured, otherwise `ok` or `unavailable`. A missing engine does not mark the API down.

### 7.7 Remaining risk

The adapter was proven against a mock of OSRM's JSON. A real Karachi road, the image health check, and extract memory still need staging. OSM will be missing some Karachi links; those come back as `no_route`. Rows saved before the new columns have `geometry_source` null. The migration file exists and has not been applied.

---

## 8. Route builder as implemented (M6, 2026-11-11)

The screen is still the driver route planner. Copy on that screen says the trip is the driver’s own journey and the stops are where a neighbour can join. Driver and Rider are still the names in the schema, the API and the rest of the UI.

### 8.1 Flow

1. Start and end: catalogue search, area list, current location, or a map tap.
2. The road line, distance and free-flow duration come from `POST /v1/routing/route` (section 7), debounced on coordinates.
3. Corridor suggestions are projected onto that road polyline once it arrives, unless the driver has already edited the checks.
4. Extra stops: search, map tap, or the centre-pin sheet. Selecting a stop and choosing another place replaces that stop and keeps its id and order.
5. Reorder with the up/down buttons or the drag handle. Pickups stay before drop-offs. Remove does not leave a duplicate behind.
6. Save is the existing daily-route create or update. The server writes `sequence`, the note, and the M5 geometry. Client distance is still ignored. Schedule and seats are unchanged.

### 8.2 Notes

`home_note`, `dest_note` and `route_stops.note` are optional text, max 160 characters. A typed landmark is stored there and in the address label. The latitude and longitude stay on the confirmed pin or on a catalog area the driver actually named. `landmarkOffset` is gone.

Seven old hardcoded pins are inactive `candidate` rows in the Karachi places file. Member search does not return inactive rows.

### 8.3 Contracts that changed

`Place` and `RouteStop` bodies accept optional `note`. `GET` daily routes return it on home, destination and each stop.

`prepareRouteStops` rejects `DUPLICATE_STOP` when two points round to the same 5 decimal places, and still rejects `INVALID_STOP_ORDER`. The builder also refuses a new stop within 40 metres. That stricter check is client-side so previously saved close stops can still be updated.

The maximum remains 20 intermediate stops. A route whose points exceed the routing cap of 12 still saves, with a straight guide and a null distance, as in section 7.

---

## 9. Discovery map as implemented (M7, 2026-11-11)

Discovery search still uses `scoreRouteForRider`. The response adds display fields only.

### 9.1 What a match returns

- `routePreview.geometrySource` and the existing encoded polyline, distance and duration.
- `stops`: the saved intermediate stops, with exact coordinates.
- `alight`: the stop nearest the rider’s destination, or `kind: "end"` with no coordinate when the saved end of the trip is nearer. Choosing it does not change the score.
- `homeLat` / `homeLng` / `destLat` / `destLng` are a stable area offset of about 120–270 m (`fuzzAreaPoint`). A boarding pin whose kind is `home` uses that same offset. Walk minutes were already computed from the real pin and are unchanged.
- A pending ride request that boards at the captain’s home returns that area point. After acceptance, the pickup coordinate is the saved one. A named stop stays exact.

### 9.2 What the map draws

Both renderers keep one map instance. They decode the stored polyline and do not call the routing API.

The full stored line is faded, and dashed when the source is not `osrm`. The boarded portion is the vertices between the boarding point and the leaving point, drawn in terracotta. Its kilometre caption is the length of that slice, and only when the source is `osrm`. A guide line is labeled as a guide. A missing polyline draws stops and the rider’s pins, and no invented road.

Selecting a route fits that line. Chips, cards and numbered pins all set the same selected id. Empty results hide the map. A tile or provider failure leaves the list in place.

The rider dashboard map (not mounted on a page yet) uses the same slice between the rider’s pickup and destination when a stored line exists. It prints no segment time.

### 9.3 Matching limitations

- Scores are still proximity, schedule and trust. There is no path-overlap percent and no detour minute.
- No per-leg durations are stored, so the portion has a distance only, never its own ETA.
- Full-trip duration is the stored free-flow value, and only when the source is `osrm`.
- The encoded line still runs through the saved start and end. The S and E pins are the area points.
- `seatsAvailable` is still one number for the whole route.
