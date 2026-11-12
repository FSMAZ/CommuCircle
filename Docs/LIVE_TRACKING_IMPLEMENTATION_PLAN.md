# CommuCircle live tracking — implementation sequence

## Done in this step

1. Audit: `Docs/LIVE_TRACKING_TECHNICAL_AUDIT.md`.
2. Partner filter on Find (`All`, `Car`, `Bike`, `Rickshaw`, `Walk`), enforced in `services/api/src/tracking/partner-visibility.ts` after the existing hex match.
3. 3D GLB files and `manifest.json` copied to `apps/web/public/assets/mobility`. `mobilityAssetKey()` names the four default models.
4. Live motion rule in `apps/web/src/features/mobility/live-follow.ts`. A model moves only when the newest GPS fix has moved, and it stays when the fix stays, wobbles, or arrives late. The preview feeds that rule one fix a second. A real trip will pass the phone fix into the same function. The renderer does not guess a position past the last fix.

## Next, in order

1. On an active trip, draw the driver’s own latest fix with `car.default` (or the registered type). Accepted riders on that trip see the same fix. Nobody else does. Reuse `TripLiveService`.
2. Persist a short GPS history with a retention window. Do not add PostGIS until a query needs `ST_DWithin`.
3. Mount the GLB layer from the mobility folder on the trip map only, using the asset keys. No invented movement.
4. Walk search against people who published a walking route, still hidden from the vehicle filters.
5. Background tracking only if a native Android app exists. The website will keep using foreground geolocation and will say when the fix stops.

Booking, seat counts, fare math, and `scoreRouteForRider` stay as they are.
