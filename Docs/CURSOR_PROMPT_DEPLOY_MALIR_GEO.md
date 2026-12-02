ROLE
You are deploying an already-built feature for CommuCircle (a carpooling app). The feature puts the Malir Cantt and Askari geographic dataset into our map, search and pickup labels. The code is on git branch `feat/malir-cantt-geo`. Review it, verify it, then take it live to production safely. Reply to me (Syed) in simple Roman Urdu, keeping English technical terms.

READ FIRST
- `geo-data/README.md`: setup, wiring, data rules, scaling notes.
- `geo-data/malir-cantt-askari/README.md` and `geo-data/malir-cantt-askari/docs/INTEGRATION.md`: dataset contract and licence rules.
- Backend: `services/api/src/malir-geo/*`, plus the merge into live search and reverse in `services/api/src/geo/geo.controller.ts` and `services/api/src/geo/geo.module.ts`.
- Frontend: `apps/web/src/features/map/maplibre/area-geo-layers.tsx`, `apps/web/src/features/map/maplibre/maplibre-canvas.tsx`, `apps/web/src/features/area-geo/*`.
- Local DB: `geo-data/docker-compose.yml`, `geo-data/initdb/10_load_dataset.sh`. The dump is `geo-data/malir-cantt-askari/docker/initdb/20_malir_cantt_askari_geo.sql.gz`.
- Production: `deploy/docker-compose.prod.yml`, `deploy/Dockerfile`, `deploy/nginx-commucircle.conf`, `deploy/Caddyfile`, `deploy/README.md`, `deploy/deploy-vps.ps1`, `deploy/direct-deploy.ps1`.

HOW IT WORKS (do not redesign this)
- The geo data lives in a SEPARATE PostGIS database, `malir_cantt_askari`. It is NOT in the main CommuCircle Postgres. The main DB stays `postgres:16-alpine` with no PostGIS, and it must not be changed.
- The API reads the geo DB through a read-only `pg` pool, using env `GEO_DATABASE_URL`. If that variable is empty, the feature turns off cleanly: `/v1/geo/*` endpoints return 503 and normal search keeps working.
- Endpoints, all authenticated: `GET /v1/geo/{autocomplete,reverse,nearby,hierarchy,categories,places,chowks,gates,features/:id,layers/:name}` and `POST /v1/geo/{snap,route}`.
- The live search box and pin labels (`GET /v1/geo/places/search` and `/v1/geo/places/reverse`) put local results first, marked `source: "area"`.

STEP 1: REVIEW (change nothing yet, report to me)
1. Run `git status` and `git diff main...feat/malir-cantt-geo --stat`. The working tree also holds OLDER uncommitted changes that are NOT part of this feature (chat, realtime, Caddyfile, nginx, docker-compose and others). List which files belong to the geo feature and which do not. Do not deploy unrelated changes without asking me.
2. Code review the geo files for bugs, SQL injection (every query must be parameterised), auth (every endpoint behind the global AuthGuard), rate limits, and error handling.
3. Check that the data rules are enforced:
   - `[GENERATED]` and "unnamed" names never reach users.
   - Gali locator names always carry "(approx.)" or an "approximate" hint, and are never shown as official names.
   - LOW and UNVERIFIED items are hidden from default suggestions.
   - Only check posts that have coordinates are offered as gates (CP5 and CP6), labelled "unconfirmed".
   - "© OpenStreetMap contributors" is shown on the map (ODbL).
4. Run the checks and paste the real output:
   - `pnpm geo:up`
   - in `services/api`: `$env:GEO_DATABASE_URL='postgresql://commucircle:commucircle_local@localhost:5435/malir_cantt_askari'; pnpm test` and `npx tsc --noEmit`
   - in `apps/web`: `npx tsc --noEmit`, `npx eslint .`, `pnpm build`
   - The API build (`pnpm --filter api build`, or the Docker `api` target).
   Expected: the geo spec passes 23/23. Two old failures, in `src/geo/nominatim.spec.ts` and `src/common/launch-routing.spec.ts`, already existed before this feature. Confirm that, and do not hide any NEW failure.
5. Then STOP. Give me a short plan for production and wait for my "OK".

STEP 2: PRODUCTION DATABASE PLAN (wait for my approval before running anything on the server)
- Add a new service, for example `geo-postgis` (image `postgis/postgis:16-3.4`), to `deploy/docker-compose.prod.yml`:
  - Internal Docker network ONLY. Do not publish its port to the internet.
  - Its own named volume.
  - A healthcheck.
  - UTF8 encoding (`POSTGRES_INITDB_ARGS: "--encoding=UTF8 --locale=C.UTF-8"`), because the dataset has Urdu names.
  - Mount `geo-data/initdb` to `/docker-entrypoint-initdb.d`, and `geo-data/malir-cantt-askari/docker/initdb` to `/seed`. Or copy both into an image. The loader only skips the psql `\restrict` / `\unrestrict` lines; it must not change any data.
- Generate a NEW strong password from environment or secrets (`GEO_POSTGRES_PASSWORD`). NEVER use the local `commucircle_local` password in production.
- After loading, create a read-only role (for example `geo_reader`: CONNECT, `USAGE ON SCHEMA geo`, `SELECT ON ALL TABLES IN SCHEMA geo`, `EXECUTE ON ALL FUNCTIONS IN SCHEMA geo`). The API must connect as this role, not as the owner.
- Add `GEO_DATABASE_URL: postgresql://geo_reader:${GEO_READER_PASSWORD}@geo-postgis:5432/malir_cantt_askari` to the `api` service `environment:` block. That block lists variables explicitly, so the variable must be added there. Make `api` depend on `geo-postgis` being healthy. Add the new variables to `deploy/.env.production.example` with no real values.
- Before ANY change on the server, take a backup of the main production database (`pg_dump`) and tell me where it is saved. Do not run Prisma migrations unless the diff actually contains one. This feature needs none.
- Never touch, reset or re-seed the main production DB. Do not create test users in production. Do not run any `seed-*` or `wipe-*` script on production.

STEP 3: DEPLOY (only after my OK)
- Commit ONLY the geo feature files (not the unrelated uncommitted work) with a clear message. Ask me before pushing.
- Deploy with our existing method (`deploy/deploy-vps.ps1` or `deploy/direct-deploy.ps1`, whichever `deploy/README.md` says is current). Bring up `geo-postgis` first, wait until it is healthy and loaded, then rebuild and restart `api` and `web`.
- Verify the data on the server, inside the geo container:
  `SELECT count(*) FROM geo.road_segments` must be 3756, `geo.intersections` 2571, `geo.directory` 344, `geo.gali_index` 374, `geo.chowks` 22.
- Rollback plan, ready before you start: set `GEO_DATABASE_URL` to empty and restart `api`. The feature turns off and the rest of the app keeps working. Write the exact commands for this.

STEP 4: LIVE VERIFICATION (on https://commucircle.com, logged in with MY real account; ask me to sign in, never create accounts)
1. URLs and routing: confirm nginx or Caddy sends `/v1/geo/*` to the API (the existing `/v1/` proxy should already cover it). Each of these must return 200 with `dataset_version` and `attribution`, not 404 or 503:
   - `/v1/geo/autocomplete?q=askari`
   - `/v1/geo/gates?area=AREA-MC`
   - `/v1/geo/layers/roads`
   - `/v1/geo/reverse?lat=24.947288&lon=67.182208`
   - `POST /v1/geo/route` from CP5 (24.9472876, 67.1822082) to CP6 (24.9342727, 67.1773624)
2. Search coverage: in the app's real search box AND in the map's "Area layers" search, test at least these and record what comes back:
   - "askari 5", "askari 4", "fouji road", "defence square", "masjid moor", "x20 roundabout", "sir syed roundabout"
   - "check post 6" (must show "(unconfirmed)")
   - "gali 1 off road 5" (must show "(approx.)")
   - "restaurant", "masjid", "school", "park", "library", "bostan lines", "falcon complex", "multan lines", "cantt quarters"
   Also check by category with `GET /v1/geo/categories`, then `/v1/geo/places?category=<each category>&area=AREA-MC`. Every category with HIGH or MEDIUM rows must return results. Report any query that returns nothing it should, any `[GENERATED]` text, and any gali shown without "approx.".
3. Map: zoom the live map to Malir Cantt and confirm that boundaries, roads, chowks, check posts (CP5 and CP6, "unconfirmed"), places and gali labels (at zoom 16 and above) show, and that "Area data © OpenStreetMap contributors" is visible. Check the browser console for errors on the map page.
4. Pickup and drop-off: drop a pin inside Askari 5 and confirm the label comes from the area data, for example "Gali … (approx.), Malir Cantonment". Drop a pin outside Malir Cantt, for example Saddar, and confirm normal geocoding still works.
5. Speed: measure `/v1/geo/autocomplete` response time on production. The target is under 50 ms on the server; report the real numbers.
6. Take screenshots of each of the above and save them to `Docs/malir-geo-screenshots/production/`.

SAFETY RULES
- Do not invent, edit or "upgrade" any geo data. Load the dump exactly as it is.
- Do not expose the geo DB port publicly. Do not put any password in git.
- Do not change the main DB image, or run destructive commands on the main DB.
- Explain before any system-wide change, and ask before push, deploy and any server command that changes state.
- If anything fails, stop, show me the real error output, and propose a fix. Do not guess.

FINAL REPORT (Roman Urdu)
Tell me: what was deployed (commit hash), the DB counts on production, the results of every URL and search check (pass or fail), the speed numbers, the screenshot paths, anything you found broken or skipped, and the exact rollback commands.
