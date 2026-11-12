# CommuCircle live tracking — technical audit

Verified against the repository on 11 Nov 2026. `Docs/MAP_FINAL_TECHNICAL_REVIEW.md` is not in this tree.

## What already exists

- The Circler map is MapLibre (`apps/web/src/features/map`). Google remains as a fallback provider. Route planning, hex corridors, place search, and share stay as they are.
- Discovery already returns approved drivers whose published route shares the rider’s hex corridor (`sharesRouteHex` in `services/api/src/discovery/discovery.service.ts`). Scoring weights are unchanged.
- A driver registers a vehicle on `Profile.driverData` (`vehicleType` such as `sedan`, `bike`, `hatchback`, `van`). There is no separate vehicle table.
- An active commute trip can store one latest fix (`CommuteTrip.liveLat`, `liveLng`, `liveHeading`, `liveAt`). `TripLiveService` accepts that fix only from the trip owner, rejects bad, stale, or future coordinates, and emits `location.updated` on the existing Socket.IO gateway (`/realtime`) to the driver and accepted riders only.
- The gateway authenticates the socket with the access token and authorises room joins. There is no Redis client in the API. One API process holds the sockets.
- Postgres is used without PostGIS. `apps/mobile` is only a package file. The product client is the Next.js app. Browser geolocation cannot promise background tracking after the phone locks or the app is killed.
- 3D models (car, bike, rickshaw, pedestrian, three LODs each, about 8 MB) now live at `apps/web/public/assets/mobility`, copied from the desktop mobility folder. Keys: `car.default`, `bike.default`, `rickshaw.default`, `pedestrian.default`.

## Product rule for this step

- All shows cars, bikes, and rickshaws whose route is already inside the rider’s hexes.
- Car, Bike, or Rickshaw shows only that vehicle.
- Walk shows a person, and hides vehicles.
- A driver’s own registered car is not published on the public map. Live position during a trip stays limited to that trip.

## Not built in this step

- GPS history, stop detection, road snapping, trip replay, PostGIS, Redis fan-out, Android foreground service, and rendering the GLB models on the map.
- Those stay later milestones on top of `TripLiveService` and the asset keys. A second tracking stack will not be added beside them.

## Risks

- `liveLat` / `liveLng` are the latest point only. Replay needs a new history table and a retention rule.
- Multi-instance deploys will miss socket events until Redis (or another shared bus) is added. It is not required for the single local API.
- Showing another person’s live dot before a seat is accepted would leak movement. Discovery keeps using the route corridor, not a live coordinate.
