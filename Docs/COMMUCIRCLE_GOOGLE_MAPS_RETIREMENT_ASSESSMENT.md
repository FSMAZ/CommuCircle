# CommuCircle — Google Maps retirement assessment

**Date**: 2026-11-11. **Decision: do not remove Google Maps.**

Google Sign-In is a separate product and is not part of this decision.

## 1. What still depends on Google Maps

Kept on purpose, as the rollback:

- Package `@vis.gl/react-google-maps` and `@types/google.maps`.
- `apps/web/src/features/map/google/` (route, discovery, driver dashboard, rider dashboard, corridor, controls, the loader).
- Facades that choose Google when `NEXT_PUBLIC_MAP_PROVIDER` is `google` or unset.
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, still empty unless a build passes it.
- The traffic layer on the Google route, discovery and driver-dashboard maps. MapLibre accepts the flag and draws no traffic.

## 2. Google APIs the MapLibre path does not need

These were already unused, or replaced, before M8:

| API | Status |
|---|---|
| Places Autocomplete | The old component was removed in M1. The loader requests no `places` library. |
| Geometry encoding | Replaced by `features/map/polyline.ts`. |
| Directions / Routes | Never called. Road geometry is the self-hosted routing API, or a straight guide. |
| Geocoding | Never called. Search is the place catalogue plus the optional Photon/Nominatim adapter. |
| Dynamic Maps (JavaScript) | Still required **only** while the provider is `google`. |
| Traffic | Only the Google renderer. There is no MapLibre replacement. |

## 3. Evidence

| Question | Evidence | Enough to delete Google? |
|---|---|---|
| Map screens have a MapLibre implementation | Route planner, discovery, both dashboards, onboarding corridor. Same props as the Google components. | No. The real signed-in pages were not exercised in this session. |
| Route editing and saving | M6 unit tests cover the draft. The server still writes geometry. A signed-in save was not repeated here. | No. |
| Discovery selection | M7 unit tests cover the slice and the area offset. The discovery page was not clicked through while signed in. | No. |
| Fallback | `NEXT_PUBLIC_MAP_PROVIDER=google` is the image default. M2 confirmed a Google build does not request MapLibre or OpenFreeMap. This session did not load a map with a real Google key. | The switch exists. A live key check does not. |
| Docker assets | The old public path 404s the worker and a landing image. The corrected path returns 200 on the local standalone server. A production image was not built or deployed. | No. |
| Tiles | OpenFreeMap allows commercial use and has no SLA (terms re-read 2026-11-11). | No. |
| Routing and geocoding | Both default to off. No Pakistan graph is running here. | No. |

## 4. What would have to be true before removal

1. A staging web image built with `NEXT_PUBLIC_MAP_PROVIDER=maplibre` serves the worker with 200, draws a map, and shows attribution.
2. A signed-in captain creates a route, edits stops, saves, reloads, and sees the stored line.
3. A signed-in circler sees discovery results, switches routes, and the selected portion stays on the stored line.
4. Catalogue search works with the geocoder disabled, and again with a private Photon if that box exists.
5. A private OSRM, if enabled, returns a road line. With it disabled, the save still stores a straight guide and a null duration.
6. The Google rollback image, built from the same commit with the provider set back to `google`, renders with the real browser key.
7. OpenFreeMap is an accepted pilot risk, or a measured Pakistan PMTiles file is already serving.
8. Two weeks of that staging setup without a map outage that blocks saving. The plan's decommission step asked for two stable weeks. That clock has not started.

Until those are true, keep the Google packages, the `features/map/google` directory, and the build-arg default of `google`.

## 5. Rollback until that approval

Rebuild the web image with `NEXT_PUBLIC_MAP_PROVIDER=google`. See `Docs/COMMUCIRCLE_MAP_OPERATIONS_RUNBOOK.md` section 3. No database change is involved. Stored polylines are the same precision-5 format either renderer draws.
