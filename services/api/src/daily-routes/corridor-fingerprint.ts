type LatLng = { lat: number; lng: number };

function roundCoord(value: number): string {
  return value.toFixed(4);
}

export function corridorFingerprint(
  home: LatLng,
  destination: LatLng,
  stops: LatLng[],
): string {
  return JSON.stringify({
    home: `${roundCoord(home.lat)},${roundCoord(home.lng)}`,
    destination: `${roundCoord(destination.lat)},${roundCoord(destination.lng)}`,
    stops: stops
      .map((stop) => `${roundCoord(stop.lat)},${roundCoord(stop.lng)}`)
      .sort(),
  });
}

export function corridorFingerprintFromDailyRoute(route: {
  homeLat: number;
  homeLng: number;
  destLat: number;
  destLng: number;
  stops: Array<{ lat: number; lng: number; sequence: number }>;
}): string {
  const orderedStops = [...route.stops].sort((a, b) => a.sequence - b.sequence);
  return corridorFingerprint(
    { lat: route.homeLat, lng: route.homeLng },
    { lat: route.destLat, lng: route.destLng },
    orderedStops.map((stop) => ({ lat: stop.lat, lng: stop.lng })),
  );
}

export function corridorFingerprintFromUpsert(body: {
  home: LatLng;
  destination: LatLng;
  stops: Array<{ lat: number; lng: number; sequence: number }>;
}): string {
  const orderedStops = [...body.stops].sort((a, b) => a.sequence - b.sequence);
  return corridorFingerprint(
    body.home,
    body.destination,
    orderedStops.map((stop) => ({ lat: stop.lat, lng: stop.lng })),
  );
}
