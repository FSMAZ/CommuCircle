# Map Provider — Technical Comparison

**Date**: 2026-11-10. Policy facts were read from each project's own page on this date (links inline). Prices for VPS hardware are **estimates** and must be re-checked before purchase.

---

## 1. The six layers of a "map" (they are separate decisions)

| Layer | What it is | Google today | Open alternative |
|---|---|---|---|
| **Geographic data** | The underlying facts: roads, buildings, POIs, names | Google's proprietary data | **OpenStreetMap** (ODbL) |
| **Map tiles** | Pre-cut pieces of that data (vector `.pbf`/MVT or raster `.png`) for a zoom/x/y grid | Served by Google with the JS API | OpenFreeMap / Protomaps PMTiles / self-built (Planetiler) |
| **Map renderer** | Client library that draws tiles, markers and lines and handles gestures | Maps JavaScript API | **MapLibre GL JS** (BSD-3) |
| **Geocoding / search** | Text → coordinates (forward), coordinates → place name (reverse), autocomplete | Places API / Geocoding API | **Photon** (Apache-2.0) or Nominatim (GPL-2.0) |
| **Routing engine** | Road graph and shortest-path: geometry, distance, duration | Directions / Routes API | **OSRM** (BSD-2) or Valhalla (MIT) |
| **Predefined locations DB** | *Our own* curated list of trusted places (universities, malls, gates) with aliases | — (not a product) | CommuCircle Postgres table (see `COMMUCIRCLE_PREDEFINED_LOCATIONS_DESIGN.md`) |

Key point: **none of these comes free by default**. The *software* is open source and the *data* is open-licensed, but every runtime service needs a server. Someone pays for it: you, a donor-funded public server with strict rules, or a commercial host.

---

## 2. Licensing and commercial-use facts

| Component | Licence | Commercial use | Obligations |
|---|---|---|---|
| OpenStreetMap data | ODbL 1.0 | Yes | Attribution "© OpenStreetMap contributors" visible on the map. **Share-alike** applies only if you publicly distribute a *derivative database*. Rendering maps ("Produced Works") does not trigger it. Keeping our own curated places in a separate table that is *not derived from OSM* avoids ambiguity (see §6). |
| MapLibre GL JS | BSD-3-Clause | Yes | Keep the licence notice in the bundle. No API key, no telemetry. |
| OpenMapTiles schema/styles (used by OpenFreeMap) | BSD-3 (code) / CC-BY 4.0 (design) | Yes | Attribution "© OpenMapTiles". |
| Protomaps basemaps | BSD-3 (code), data ODbL | Yes | OSM attribution. |
| Photon | Apache-2.0 | Yes | — |
| Nominatim | GPL-2.0 | Yes (server-side use is fine) | — |
| OSRM | BSD-2-Clause | Yes | — |
| Valhalla | MIT | Yes | — |

## 3. Public free servers — what is actually allowed

| Public service | Policy (verified 2026-11-10) | Usable for CommuCircle production? |
|---|---|---|
| `tile.openstreetmap.org` raster tiles | Valid User-Agent/Referer, visible attribution, cache ≥7 days, no bulk/prefetch; "may block access, without notice"; no SLA. [policy](https://operations.osmfoundation.org/policies/tiles/) | **No** (raster only, no SLA, donor capacity). Fine for local development only. |
| `nominatim.openstreetmap.org` | **Max 1 req/s total for the whole app**; **autocomplete is explicitly forbidden** ("must not implement such a service on the client side"); must be switchable without an app update. [policy](https://operations.osmfoundation.org/policies/nominatim/) | **No** for search-as-you-type. Acceptable only for rare, server-side, cached reverse lookups during development. |
| `router.project-osrm.org` (FOSSGIS demo) | "Restricted to **reasonable, non-commercial use-cases**. Do not exceed 1 request per second. … no guarantees". [wiki](https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server) | **No.** CommuCircle is commercial, so we must self-host. |
| `photon.komoot.io` | "Welcome to use … as long as the number of requests stay in a reasonable limit. Extensive usage will be throttled or completely banned. No guarantees." [README](https://github.com/komoot/photon) | Development and pilot only. Self-host for production. |
| **OpenFreeMap** public vector tiles | "Completely free: **no limits** on the number of map views or requests. No registration, no API keys, no cookies." "Is commercial usage allowed? **Yes.**" No SLA. Offline download limits apply. [site](https://openfreemap.org/) | **Yes, as a starting point**, with a style URL that can be switched by environment variable and a self-hosted fallback planned. |

## 4. Google Maps Platform — current cost reference

From [Google's pricing list](https://developers.google.com/maps/billing-and-pricing/pricing) (read 2026-11-10). Per SKU, per month, **first 10,000 billable events free**, then per 1,000:

| SKU | Free / month | 10,001–100k (per 1k) |
|---|---|---|
| Dynamic Maps (JS) | 10,000 loads | $7.00 |
| Autocomplete Requests | 10,000 | $2.83 |
| Geocoding | 10,000 | $5.00 |
| Routes: Compute Routes Essentials | 10,000 | $5.00 |
| Places Details Essentials | 10,000 | $5.00 |

Google's own worked example: 200,000 autocomplete requests in a month cost **$481.70**. Separately, Google's Platform Terms restrict caching Google content and showing Google Places results on non-Google maps. *(Please confirm the current clause in the Google Maps Platform Terms before relying on it.)* That restriction is why Google-sourced coordinates **must not** be copied into our own locations database.

**What CommuCircle actually uses from Google today** (verified in code; see the architecture doc §1):

- Dynamic Maps (JS) on 5 screens
- the Places library loaded by default (the autocomplete component exists but **is never rendered**)
- the TrafficLayer
- the `geometry` library, only to encode a **straight-line** polyline

No Directions, no Geocoding.

## 5. Option comparison for CommuCircle

Scores are 1–5, where 5 is best for our constraints.

| Criterion | A. Stay on Google | B. MapLibre + public free services only | **C. MapLibre + OpenFreeMap tiles + self-hosted Photon + OSRM (recommended)** | D. MapLibre + Valhalla instead of OSRM | E. Commercial OSM host (MapTiler / Stadia / Geoapify) |
|---|---|---|---|---|---|
| Cost at pilot scale | 4 (free caps) | 5 | 4 | 4 | 3–4 (free tiers, then paid) |
| Cost at 100k MAU | 1 | n/a (policy violation) | 4 | 4 | 2–3 |
| Commercial terms OK | 5 | **1** (OSRM demo non-commercial, Nominatim no autocomplete) | 5 | 5 | 5 |
| Road routing quality (Karachi) | 5 (with traffic) | 3 | 3 (OSM roads, **no live traffic**) | 3 | 3 |
| Search quality for Karachi POIs | 5 | 2 | 3 → **4 with our curated catalogue** | 3 → 4 | 3 |
| Multi-stop routing | 5 | 3 | 5 (`/route` takes N waypoints) | 5 | 4 |
| Corridor / segment features (map-matching, nearest-on-route) | 3 | 1 | 4 (`/nearest`, `/match`) | 5 (`trace_attributes`, isochrones) | 3 |
| Ops burden | 5 | 4 | 3 | 2 (heavier build) | 4 |
| Vendor lock-in | 1 | 5 | 5 | 5 | 3 |
| Privacy (no user location sent to an ad company) | 2 | 3 | **5** (self-hosted) | 5 | 3 |

**Why OSRM over Valhalla to start**: OSRM is smaller to operate and faster per query. Its HTTP API (`/route/v1/driving/{lon,lat;…}?overview=full&geometries=polyline`) returns an **encoded polyline at precision 5**, the same format already stored in `DailyRoute.encodedPolyline`, so no schema format change is needed. Valhalla stays the documented alternative if we later need time-dependent costing, isochrones or richer map-matching.

**Why Photon over Nominatim**: Photon is built for **search-as-you-type** with typo tolerance and location bias, which is exactly the autocomplete case that Nominatim forbids on its public server and is not designed for.

## 6. Self-hosting sizing (Pakistan extract)

Geofabrik's `pakistan-latest.osm.pbf` is **150 MB** (verified 2026-11-10, [download page](https://download.geofabrik.de/asia/pakistan.html)). Country scale is small.

| Service | Build-time need | Run-time need | Notes |
|---|---|---|---|
| OSRM (car, MLD) | ~2–4 GB RAM for `osrm-extract`/`partition`/`customize` (estimate for a ~150 MB pbf) | ~0.5–1.5 GB RAM, 1–2 GB disk | Rebuild weekly or monthly from fresh Geofabrik data. A build can run on a laptop or CI and only the `.osrm*` files are shipped. |
| Photon (Pakistan only) | Import via Nominatim of the Pakistan extract, **or** a country dump if GraphHopper publishes one for PK (**UNKNOWN**: the README says "selected country datasets") | ~2–4 GB heap + OS cache; disk a few GB | The README sizes **planet** at 95 GB disk / 64 GB RAM. Country scale is orders of magnitude smaller. |
| Tiles | None if using OpenFreeMap | — | Later option: `pmtiles extract` of Pakistan from a Protomaps planet build → a single file (~hundreds of MB, estimate) served by the existing host nginx with HTTP range requests. |

**Recommended box**: a **separate small VPS, 4 vCPU / 8 GB RAM / 80 GB SSD** (typically ~US$15–40/month at budget providers; *estimate, verify*). Run OSRM and Photon there behind the API. Do not co-locate them on the current shared VPS: OSRM and Photon memory spikes must not starve Postgres or the API.

## 7. Data-quality caveats (honest)

- **OSM coverage of Karachi**: major roads are well mapped. Small lanes, gate names and newer housing schemes (Bahria Town precincts, DHA Phase 8 sub-areas) are uneven. This is **why** a curated, verified catalogue sits in front of Photon.
- **No live traffic**: OSRM durations are free-flow estimates. Karachi peak-hour times can be **much** longer, so the UI must say "≈ 35 min (typical, without traffic)". We can calibrate later with real CommuteTrip timings that we collect ourselves.
- Losing Google's **TrafficLayer** is the one real feature regression. It is currently on by default in `route-map.tsx`. Decision needed: accept the loss (recommended: commuters already know their traffic) or keep Google only for that layer (not recommended; it keeps the key and billing).
