# CommuCircle — Map production readiness

**Date**: 2026-11-11. Not deployed. Google Maps is still the default renderer and the rollback.

This is the hosting and configuration picture after M8. Behaviour of the maps themselves is in `Docs/COMMUCIRCLE_MAP_ARCHITECTURE.md` sections 6–9. Day-to-day checks are in `Docs/COMMUCIRCLE_MAP_OPERATIONS_RUNBOOK.md`. The retirement decision is in `Docs/COMMUCIRCLE_GOOGLE_MAPS_RETIREMENT_ASSESSMENT.md`.

## 1. What runs where

The application compose file (`deploy/docker-compose.prod.yml`) is four services on one host: Postgres 16, the NestJS API, the Next.js web app, and the admin app. Caddy terminates HTTPS for `commucircle.com` and `admin.commucircle.com`.

OSRM and Photon are **not** in that file. `deploy/geo/docker-compose.geo.yml` is a lab file for a separate machine. Do not add it to the app host. This document does not assume any other project's VPS is free.

| Piece | Where it runs today | What production should do |
|---|---|---|
| Next.js web | App host, container port 3000, published on `127.0.0.1:3030` | Keep. MapLibre JS is in the web bundle and loads only on map screens. |
| NestJS API | App host, port 3001, `127.0.0.1:3011` | Keep. Routing and geocoding stay behind authenticated `/v1` routes. |
| Postgres | App host, volume `cc_pg_data` | Keep. Places, routes and geometry columns live here. |
| MapLibre | In the browser | WebGL 2 required. No WebGL 2 shows "The map couldn't load." The list and save still work. |
| Tiles, glyphs, sprites | OpenFreeMap public style, fetched by the browser | Acceptable for a pilot. No SLA. Switch by rebuilding with another `NEXT_PUBLIC_MAP_STYLE_URL`. |
| Geocoding | Off (`GEOCODING_PROVIDER=none`) | Catalogue plus a manual pin. Turn on only against a private Photon. |
| Routing | Off (`ROUTING_PROVIDER=none`) | Straight guide, null distance and duration. Turn on only against a private OSRM. |
| OSM updates | Not running | A weekly or monthly job on the geo machine, not on the app host. |

## 2. Docker static files

Next's standalone server is `apps/web/server.js`. It serves files from `path.join(serverDir, "public")`, which is `apps/web/public` inside the image.

The previous Dockerfile copied `public/` to `/app/public`. Against the standalone server from the last local `next build`:

| URL | `/app/public` (old copy) | `/app/apps/web/public` (fixed copy) |
|---|---|---|
| `/vendor/maplibre/maplibre-gl-worker.mjs` | **404** | **200**, 518,806 bytes |
| `/images/landing/hero-car.png` | **404** | **200**, 1,047,324 bytes |

The worker is produced by `apps/web/scripts/copy-maplibre-worker.mjs` during `pnpm --filter web build`, then copied with the rest of `public`. MapLibre CSS is imported from the package and bundled. It is not a file under `public/`. Glyphs, sprites and vector tiles come from the style URL (OpenFreeMap), not from this image.

This was **not** a rebuilt production image and **not** a check of the live VPS. The web container health check now requests the worker URL, so a future image with the wrong copy fails its health check.

## 3. Configuration

`NEXT_PUBLIC_*` values are inlined when the web image is built. Changing `deploy/.env` and restarting the container does not change the renderer.

| Name | When it applies | Default in the image | Secret? |
|---|---|---|---|
| `NEXT_PUBLIC_MAP_PROVIDER` | Build arg | `google` | No. `google` or `maplibre`. |
| `NEXT_PUBLIC_MAP_STYLE_URL` | Build arg | `https://tiles.openfreemap.org/styles/positron` | No. A public style URL. |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Build arg | empty | Browser key only. Restrict by HTTP referrer. Empty means the Google renderer shows the missing-map state. |
| `NEXT_PUBLIC_APP_ENV` | Build arg | `production` | No. |
| `API_PROXY_TARGET` | Baked into rewrites at build (`http://api:3001`) and also set at runtime | `http://api:3001` | No. |
| `GEOCODING_PROVIDER`, `GEOCODING_BASE_URL` | API runtime | `none`, empty | The URL is an internal address. Do not use `NEXT_PUBLIC_`. |
| `ROUTING_PROVIDER`, `ROUTING_BASE_URL` | API runtime | `none`, empty | Same. The public OSRM demo is refused by the API. |

`deploy/.env.production.example` lists the names with empty or safe defaults. No real key was added.

## 4. Tiles: OpenFreeMap now, a self-hosted file later

Checked again on 2026-11-11.

- Terms (updated 14 October 2026): the service is free and as-is. It may be discontinued without notice. Commercial use is allowed. There is no SLA and no support plan.
- No published request cap for normal map views. Offline downloads are capped at 3,000 tiles or 50 MB, 4 parallel requests, and a unique User-Agent. CommuCircle does not download tiles for offline use.
- Attribution is required. MapLibre's control is always expanded (`compact: false`) and reads the style's attribution: OpenFreeMap, OpenMapTiles, OpenStreetMap.
- Requests may pass through Cloudflare. The browser, not the API, loads the tiles, so a member's signed-in identity is not sent to OpenFreeMap. The tile request does reveal the IP and the tiles around the map view.

**Fallback if OpenFreeMap is down or withdrawn**

1. The map shows "The map couldn't load" if the style errors or has not loaded within 12 seconds. Saving a route does not depend on tiles.
2. Rebuild the web image with `NEXT_PUBLIC_MAP_PROVIDER=google` and a referrer-restricted Maps key. That is the immediate rollback.
3. Or rebuild with a different `NEXT_PUBLIC_MAP_STYLE_URL` (another host, or the self-hosted style below).

**Self-hosted tiles, when the pilot needs a file it controls**

Do not download a planet extract onto the app VPS as part of this work. A planet PMTiles archive is tens of gigabytes and the build wants a large machine.

A later cut, measured before anyone buys disk:

1. Build or download a **Pakistan** (or Karachi metro) PMTiles file. Expect hundreds of megabytes to a few gigabytes. Record the real size. A planet file is the wrong scope.
2. Serve that single file with Caddy or nginx with HTTP range requests. MapLibre reads byte ranges. No tile server process is required.
3. Publish a style JSON whose vector source points at that file, with the same OpenMapTiles schema the current style uses, plus visible OSM attribution.
4. Rebuild the web image with that style URL.
5. Replace the file on a weekly or monthly cadence: write `pakistan-<date>.pmtiles`, then point the stable URL at it (symlink or Caddy handle). Keep the previous file until the new one has been requested successfully.
6. Disk: the file, one previous copy, and headroom. Bandwidth: only the tiles members actually view, which for Karachi commute zoom levels is small compared with a planet CDN.

Hosted tiles (MapTiler, Stadia, Protomaps hosted, or an OpenFreeMap sponsorship) are the alternative if nobody will own that file. They add a bill that grows with views and a vendor key. Put that key in a server-side proxy if the vendor forbids a browser key. Do not invent a `NEXT_PUBLIC_` secret for it.

## 5. Routing and geocoding

| Choice | Recurring cost | Who operates it | Fit |
|---|---|---|---|
| Leave both off | $0 | Nobody | Honest for launch: catalogue search, manual pin, straight guide, no invented ETA. |
| Self-host Pakistan OSRM + Photon on a **separate** box | About US$15–40/month for 4 vCPU, 8 GB RAM, 80 GB SSD. Confirm the current price. | Someone rebuilds the graph weekly or monthly. Extract wants about 4 GB RAM. The running router wants about 1 GB. Photon wants a few GB of heap. | The recommended production path when road lines and search-beyond-catalogue matter. |
| Public demo hosts | $0 until they block you | Nobody, and that is the problem | **Do not.** `router.project-osrm.org` is non-commercial and the API refuses it. `photon.komoot.io` and public Nominatim have no autocomplete-friendly production terms. |
| A commercial routing/geocoding API | Usage-priced | The vendor | Possible later. Keep it behind the existing API so the browser never sees the credential. |

The app host should stay sized for Postgres, API and two Next servers. Do not co-locate an OSRM extract with Postgres. This repo does not record the live VPS CPU, RAM or disk. Measure that machine before adding anything. If it is a small 2 vCPU / 4 GB box, it is enough for the current compose and not enough for a geo build.

## 6. Reliability already in the code

- Style or worker failure, missing WebGL 2, and a style that does not load within 12 seconds: the map area says it could not load. Route save still works.
- After the style has loaded, a single tile error is left to MapLibre to retry. It does not wipe the map.
- Routing or geocoding down: the API returns a straight guide or catalogue-only results. `GET /v1/health` stays `status: ok` and sets the component to `unavailable`. Alert on the component, not on `status`.
- Logs for those failures name the provider and the error class. Fetch helpers do not put the request URL into the log, because that URL would contain the searched text or the pin.
- Rate limits: geocoding search 120/min, reverse 30/min, routing 60/min, per account, in memory, per API process. A second API replica would not share the counters.
- Routing accepts at most 12 points inside the Pakistan bounds. A longer daily route still saves, with a straight guide and a null distance.

## 7. Security notes from this pass

- `/v1/geocoding/*`, `/v1/routing/route` and `/v1/places/*` require a signed-in member. `/v1/health` is public and returns no coordinates.
- Discovery still fuzzes the captain home and destination in the search payload. The stored polyline itself still passes through the saved ends.
- CORS is the existing `CORS_ORIGINS` list. The geo box must not be published on a public port. The lab compose binds OSRM to `127.0.0.1`.
- The Google Maps key, if set, is visible in the browser bundle. Restrict it by referrer and to the Maps JavaScript API. Google Sign-In uses `GOOGLE_CLIENT_ID` and is a different product. Leave Sign-In alone.
- No new location field is collected. Health pings the geocoder origin with no query string.

## 8. What was not verified

- A freshly built production image, and the live VPS.
- A signed-in captain or circler session against a staging API and database.
- A real Pakistan OSRM graph or Photon index.
- A phone, a low-bandwidth link, and a browser without WebGL 2 (the code path exists; this machine could not disable WebGL 2).
- OpenFreeMap under load, or a PMTiles file (none was downloaded).
