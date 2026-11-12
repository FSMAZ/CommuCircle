import type { DraftStop, PlacePoint, StopKind } from "@/features/routes/types";

/** Matches the daily-route API. Home and destination are not part of this count. */
export const MAX_ROUTE_STOPS = 20;

/** Builder rule for a new or moved stop. The API still accepts older rows that are merely nearby. */
export const DUPLICATE_STOP_METERS = 40;

export type StopChange =
  | { ok: true; stops: DraftStop[]; announcement: string }
  | { ok: false; stops: DraftStop[]; message: string };

function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function stopLabel(stop: DraftStop, stops: readonly DraftStop[]) {
  const same = stops.filter((item) => item.kind === stop.kind);
  const index = same.findIndex((item) => item.clientId === stop.clientId);
  const noun = stop.kind === "pickup" ? "Pickup" : "Drop-off";
  return `${noun} ${index + 1}`;
}

export function isNearExistingPoint(
  point: { lat: number; lng: number },
  others: ReadonlyArray<{ lat: number; lng: number }>,
  meters = DUPLICATE_STOP_METERS,
) {
  return others.some((other) => haversineMeters(point, other) < meters);
}

function occupiedPoints(
  stops: readonly DraftStop[],
  anchors: { home: PlacePoint | null; destination: PlacePoint | null },
  exceptClientId?: string,
) {
  const points: Array<{ lat: number; lng: number }> = [];
  if (anchors.home) points.push(anchors.home);
  if (anchors.destination) points.push(anchors.destination);
  for (const stop of stops) {
    if (stop.clientId !== exceptClientId) points.push(stop);
  }
  return points;
}

function orderStops(stops: readonly DraftStop[]) {
  return [
    ...stops.filter((stop) => stop.kind === "pickup"),
    ...stops.filter((stop) => stop.kind === "dropoff"),
  ];
}

/** How far a point sits along the start → end line. 0 is the start, 1 is the end. */
function progressAlong(
  start: { lat: number; lng: number },
  end: { lat: number; lng: number },
  point: { lat: number; lng: number },
) {
  const dx = end.lng - start.lng;
  const dy = end.lat - start.lat;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-12) return 0;
  return ((point.lng - start.lng) * dx + (point.lat - start.lat) * dy) / len2;
}

/**
 * Pickups stay before drop-offs. Inside each group, stops follow the journey
 * from start to end so the road does not visit a later place and then turn back.
 */
export function arrangeStopsAlongJourney(
  stops: readonly DraftStop[],
  anchors: { home: PlacePoint | null; destination: PlacePoint | null },
) {
  if (!anchors.home || !anchors.destination) return orderStops(stops);
  const start = anchors.home;
  const end = anchors.destination;
  const along = (kind: StopKind) =>
    stops
      .filter((stop) => stop.kind === kind)
      .slice()
      .sort(
        (a, b) =>
          progressAlong(start, end, a) - progressAlong(start, end, b) ||
          a.clientId.localeCompare(b.clientId),
      );
  return [...along("pickup"), ...along("dropoff")];
}

export function addDraftStop(
  stops: readonly DraftStop[],
  kind: StopKind,
  place: PlacePoint,
  anchors: { home: PlacePoint | null; destination: PlacePoint | null },
  clientId: string,
): StopChange {
  if (stops.length >= MAX_ROUTE_STOPS) {
    return {
      ok: false,
      stops: stops.slice(),
      message: `This route already has ${MAX_ROUTE_STOPS} stops.`,
    };
  }
  if (isNearExistingPoint(place, occupiedPoints(stops, anchors))) {
    return {
      ok: false,
      stops: stops.slice(),
      message: "That place is already on this route.",
    };
  }
  const stop: DraftStop = {
    clientId,
    kind,
    ...place,
    optional: kind === "dropoff",
  };
  const inserted =
    kind === "pickup"
      ? [...stops.filter((item) => item.kind === "pickup"), stop, ...stops.filter((item) => item.kind === "dropoff")]
      : [...stops, stop];
  const next = arrangeStopsAlongJourney(inserted, anchors);
  return { ok: true, stops: next, announcement: `${kind === "pickup" ? "Pickup" : "Drop-off"} added.` };
}

export function replaceDraftStop(
  stops: readonly DraftStop[],
  clientId: string,
  place: PlacePoint,
  anchors: { home: PlacePoint | null; destination: PlacePoint | null },
): StopChange {
  const current = stops.find((stop) => stop.clientId === clientId);
  if (!current) {
    return { ok: false, stops: stops.slice(), message: "That stop is no longer on the route." };
  }
  if (isNearExistingPoint(place, occupiedPoints(stops, anchors, clientId))) {
    return {
      ok: false,
      stops: stops.slice(),
      message: "That place is already on this route.",
    };
  }
  const next = stops.map((stop) =>
    stop.clientId === clientId
      ? {
          ...stop,
          address: place.address,
          lat: place.lat,
          lng: place.lng,
          placeId: place.placeId,
          note: place.note ?? stop.note ?? null,
        }
      : stop,
  );
  return {
    ok: true,
    stops: arrangeStopsAlongJourney(next, anchors),
    announcement: `${stopLabel(current, stops)} updated.`,
  };
}

export function relocateDraftStop(
  stops: readonly DraftStop[],
  clientId: string,
  point: { lat: number; lng: number },
  anchors: { home: PlacePoint | null; destination: PlacePoint | null },
): StopChange {
  const current = stops.find((stop) => stop.clientId === clientId);
  if (!current) return { ok: false, stops: stops.slice(), message: "That stop is no longer on the route." };
  if (isNearExistingPoint(point, occupiedPoints(stops, anchors, clientId))) {
    return {
      ok: false,
      stops: stops.slice(),
      message: "That place is already on this route.",
    };
  }
  const next = stops.map((stop) =>
    stop.clientId === clientId ? { ...stop, lat: point.lat, lng: point.lng } : stop,
  );
  return {
    ok: true,
    stops: arrangeStopsAlongJourney(next, anchors),
    announcement: `${stopLabel(current, stops)} moved.`,
  };
}

export function removeDraftStop(stops: readonly DraftStop[], clientId: string): StopChange {
  const current = stops.find((stop) => stop.clientId === clientId);
  if (!current) return { ok: true, stops: stops.slice(), announcement: "" };
  return {
    ok: true,
    stops: stops.filter((stop) => stop.clientId !== clientId),
    announcement: `${stopLabel(current, stops)} removed.`,
  };
}

export function moveDraftStop(
  stops: readonly DraftStop[],
  clientId: string,
  direction: -1 | 1,
): StopChange {
  const index = stops.findIndex((stop) => stop.clientId === clientId);
  if (index < 0) return { ok: true, stops: stops.slice(), announcement: "" };
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= stops.length) {
    return { ok: true, stops: stops.slice(), announcement: "" };
  }
  const moving = stops[index]!;
  const target = stops[nextIndex]!;
  if (moving.kind !== target.kind) {
    return {
      ok: false,
      stops: stops.slice(),
      message: "Pickups stay before drop-offs.",
    };
  }
  const next = stops.slice();
  next[index] = target;
  next[nextIndex] = moving;
  const placed = stopLabel(moving, next);
  return {
    ok: true,
    stops: next,
    announcement: direction < 0 ? `${placed} moved up.` : `${placed} moved down.`,
  };
}

/** Drop `clientId` onto the row identified by `beforeClientId`. Same kind only. */
export function reorderDraftStop(
  stops: readonly DraftStop[],
  clientId: string,
  beforeClientId: string,
): StopChange {
  if (clientId === beforeClientId) return { ok: true, stops: stops.slice(), announcement: "" };
  const from = stops.findIndex((stop) => stop.clientId === clientId);
  const onto = stops.find((stop) => stop.clientId === beforeClientId);
  if (from < 0 || !onto) return { ok: true, stops: stops.slice(), announcement: "" };
  const moving = stops[from]!;
  if (moving.kind !== onto.kind) {
    return {
      ok: false,
      stops: stops.slice(),
      message: "Pickups stay before drop-offs.",
    };
  }
  const without = stops.filter((stop) => stop.clientId !== clientId);
  const insertAt = without.findIndex((stop) => stop.clientId === beforeClientId);
  const next = without.slice();
  next.splice(insertAt, 0, moving);
  return {
    ok: true,
    stops: orderStops(next),
    announcement: `${stopLabel(moving, next)} reordered.`,
  };
}
