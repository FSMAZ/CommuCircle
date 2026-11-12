# CommuCircle — Map operations runbook

**Date**: 2026-11-11. Nothing in this runbook has been executed on the production VPS.

## 1. What healthy looks like

`GET /v1/health` (public, no coordinates):

```json
{
  "status": "ok",
  "components": {
    "routing": "disabled",
    "geocoding": "disabled"
  }
}
```

`disabled` means the provider is `none`. That is the default and is healthy. `unavailable` means a provider is configured and its host did not answer. The API status stays `ok` either way, so the container is not restarted for a geo outage. Alert on `unavailable`.

The web container is healthy when `GET /vendor/maplibre/maplibre-gl-worker.mjs` returns 200. That file is required for MapLibre. It is also present when the renderer is still Google, because the image build always copies it.

## 2. Deploy a map-config change

Map renderer and style are **build** args. On the app host, from `deploy/`, after editing `.env` (never commit that file):

```bash
docker compose -f docker-compose.prod.yml --env-file .env up -d --build web
```

Confirm:

- `docker inspect` of the web container shows a healthy worker check.
- A browser request for `/vendor/maplibre/maplibre-gl-worker.mjs?v=6.15.0` is 200.
- View source or the network panel shows the intended provider. `google` loads `maps.googleapis.com`. `maplibre` loads the style host and does not load the Google Maps script.

API geo settings are runtime. After changing `GEOCODING_*` or `ROUTING_*` in `.env`:

```bash
docker compose -f docker-compose.prod.yml --env-file .env up -d api
```

Then `GET /v1/health` and read `components`. Do not point `ROUTING_BASE_URL` at `router.project-osrm.org`. The process will refuse it and stay on the straight guide.

## 3. Rollback to Google Maps

1. Set `NEXT_PUBLIC_MAP_PROVIDER=google`.
2. Set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` to the existing referrer-restricted browser key, or leave it empty if production has been running without one.
3. Rebuild **only** the web image, as above.
4. Do not delete `features/map/google/` or the npm packages. They are the rollback.

Google Sign-In is unrelated. Do not rotate `GOOGLE_CLIENT_ID` as part of a map rollback.

## 4. OpenFreeMap is down

Members see "The map couldn't load" within about 12 seconds. They can still save a route from the stop list.

Choose one:

- Wait. Tile errors after a successful style load are retried by MapLibre and do not blank a map that already drew.
- Rebuild with `NEXT_PUBLIC_MAP_PROVIDER=google` (section 3).
- Rebuild with a spare style URL, once one exists (section 5).

Do not scrape or bulk-download OpenFreeMap tiles. Their terms cap offline downloads and they may stop the service without notice.

## 5. Standing up a private tile file

Do this only after measuring disk. Do not download a planet file onto the app VPS.

1. Produce a Pakistan PMTiles file on a build machine (Planetiler or a Protomaps regional extract). Record the byte size.
2. Copy it to a disk that can hold two copies.
3. Serve it with range requests. Caddy does this for a static file. Keep OSM, OpenMapTiles and OpenFreeMap attribution in the style JSON if the style is derived from theirs.
4. Point `NEXT_PUBLIC_MAP_STYLE_URL` at that style and rebuild the web image.
5. Weekly or monthly: build a new file, switch the stable URL, delete the previous file only after the new one has served a real map.

## 6. Standing up routing and geocoding

Use a machine other than the app host. Guide figures, not a measurement of a purchased server: 4 vCPU, 8 GB RAM, 80 GB SSD. The OSRM extract step wants about 4 GB RAM. The running router wants about 1 GB. Photon wants a few GB of heap. Confirm the monthly price (the comparison doc estimated US$15–40).

1. Build the Pakistan graph with `deploy/geo/build-osrm.sh`. That script downloads the Geofabrik Pakistan extract. Run it on the geo machine.
2. Start `deploy/geo/docker-compose.geo.yml` with the port bound to a private interface, not `0.0.0.0` on the public internet.
3. Set the API `ROUTING_PROVIDER=osrm` and `ROUTING_BASE_URL` to that private URL. Set `ROUTING_DATA_VERSION` to the extract date.
4. For search beyond the catalogue, run Photon on the same machine and set `GEOCODING_PROVIDER=photon` and `GEOCODING_BASE_URL`. Do not use the public Photon demo for production.
5. Watch `components.routing` and `components.geocoding`.

Rebuild the graph when the extract is refreshed. Old routes keep the polyline they stored. New saves pick up the new graph and the new `geometryDataVersion`.

## 7. Backup

- Postgres volume `cc_pg_data` is the backup that matters for routes, stops, places and stored polylines. Map tiles are not in Postgres.
- A PMTiles file, once you have one, is replaceable from the next extract. Keep one previous file until the new one works.
- The Google key and JWT secret live only in `deploy/.env` on the server.

## 8. Logs

Routing and geocoding warnings look like `Routing provider "osrm" failed (timeout)`. They do not include coordinates or the request URL. If a log line contains a latitude, treat that as a defect.

Health checks every 30 seconds reuse a cached ping, so they do not call the geo host on every probe.
