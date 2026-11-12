export type DrivePoint = { lat: number; lng: number };

/**
 * Napier Road, Karachi. These vertices are the OpenStreetMap way,
 * so the line sits on the road a person would actually save.
 */
export const ROAD: DrivePoint[] = [
  { lat: 24.861689, lng: 67.0002659 },
  { lat: 24.860761, lng: 67.0011459 },
  { lat: 24.8604032, lng: 67.0013421 },
  { lat: 24.8590339, lng: 67.0021133 },
];

export const ROUTE_STOPS: Array<{ name: string; lat: number; lng: number }> = [
  { name: "Home", lat: ROAD[0].lat, lng: ROAD[0].lng },
  { name: "Pickup", lat: ROAD[1].lat, lng: ROAD[1].lng },
  { name: "Office", lat: ROAD[3].lat, lng: ROAD[3].lng },
];

/** How long a vehicle waits at each stop, the way a pickup would. */
export const DWELL_MS = 8_000;
/** City pace, slow enough to see the model follow the line. */
export const SPEED_MPS = 7.5;

export type RoutePose = {
  lat: number;
  lng: number;
  heading: number;
  speed: number;
  status: "active" | "stopped";
  /** Stop name while waiting, or the next stop while driving. */
  place: string;
};

type DwellSeg = {
  kind: "dwell";
  start: number;
  end: number;
  lat: number;
  lng: number;
  heading: number;
  place: string;
};

type DriveSeg = {
  kind: "drive";
  start: number;
  end: number;
  fromM: number;
  toM: number;
  place: string;
};

type Segment = DwellSeg | DriveSeg;

function bearing(a: DrivePoint, b: DrivePoint): number {
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function metres(a: DrivePoint, b: DrivePoint): number {
  const lat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const dy = (b.lat - a.lat) * 110_540;
  const dx = (b.lng - a.lng) * 111_320 * Math.cos(lat);
  return Math.hypot(dx, dy);
}

const cumulative: number[] = [0];
for (let index = 1; index < ROAD.length; index += 1) {
  cumulative.push(cumulative[index - 1] + metres(ROAD[index - 1], ROAD[index]));
}

const stopMetres = [
  { name: "Home", m: cumulative[0] },
  { name: "Pickup", m: cumulative[1] },
  { name: "Office", m: cumulative[cumulative.length - 1] },
];

function sample(distanceM: number, direction: 1 | -1): DrivePoint & { heading: number } {
  const total = cumulative[cumulative.length - 1] || 1;
  const target = Math.min(total, Math.max(0, distanceM));
  for (let index = 1; index < ROAD.length; index += 1) {
    if (target > cumulative[index] && index < ROAD.length - 1) continue;
    const fromM = cumulative[index - 1];
    const span = cumulative[index] - fromM || 1;
    const t = Math.min(1, Math.max(0, (target - fromM) / span));
    const from = ROAD[index - 1];
    const to = ROAD[index];
    const heading = direction > 0 ? bearing(from, to) : bearing(to, from);
    return {
      lat: from.lat + (to.lat - from.lat) * t,
      lng: from.lng + (to.lng - from.lng) * t,
      heading,
    };
  }
  const last = ROAD[ROAD.length - 1];
  return { ...last, heading: bearing(ROAD[ROAD.length - 2], last) };
}

function buildSchedule(): { segments: Segment[]; cycleMs: number } {
  const sequence = [...stopMetres, stopMetres[1], stopMetres[0]];
  const segments: Segment[] = [];
  let cursor = 0;
  for (let index = 0; index < sequence.length - 1; index += 1) {
    const here = sequence[index];
    const next = sequence[index + 1];
    const direction: 1 | -1 = next.m >= here.m ? 1 : -1;
    const facing = sample(here.m, direction);
    segments.push({
      kind: "dwell",
      start: cursor,
      end: cursor + DWELL_MS,
      lat: facing.lat,
      lng: facing.lng,
      heading: facing.heading,
      place: here.name,
    });
    cursor += DWELL_MS;
    const driveMs = (Math.abs(next.m - here.m) / SPEED_MPS) * 1000;
    segments.push({
      kind: "drive",
      start: cursor,
      end: cursor + driveMs,
      fromM: here.m,
      toM: next.m,
      place: next.name,
    });
    cursor += driveMs;
  }
  return { segments, cycleMs: cursor };
}

const schedule = buildSchedule();

/** One out-and-back: Home, Pickup, Office, Pickup, Home. */
export const cycleMs = schedule.cycleMs;

export function firstStopWindow(name: string): { start: number; end: number } {
  const dwell = schedule.segments.find(
    (segment) => segment.kind === "dwell" && segment.place === name,
  );
  if (!dwell) throw new Error(`No stop named ${name}`);
  return { start: dwell.start, end: dwell.end };
}

/** Where one added vehicle is along the saved route. Time loops the commute. */
export function poseAt(elapsedMs: number): RoutePose {
  const span = schedule.cycleMs || 1;
  const local = ((elapsedMs % span) + span) % span;
  const segment =
    schedule.segments.find((item) => local >= item.start && local < item.end) ??
    schedule.segments[schedule.segments.length - 1];
  if (segment.kind === "dwell") {
    return {
      lat: segment.lat,
      lng: segment.lng,
      heading: segment.heading,
      speed: 0,
      status: "stopped",
      place: segment.place,
    };
  }
  const portion = segment.end === segment.start ? 1 : (local - segment.start) / (segment.end - segment.start);
  const distance = segment.fromM + (segment.toM - segment.fromM) * portion;
  const point = sample(distance, segment.toM >= segment.fromM ? 1 : -1);
  return {
    lat: point.lat,
    lng: point.lng,
    heading: point.heading,
    speed: SPEED_MPS,
    status: "active",
    place: segment.place,
  };
}

export function partnerOffsetMs(index: number, count = 3): number {
  if (count <= 1) return 0;
  return Math.round((schedule.cycleMs * index) / count);
}

export const PARTNERS: Array<{
  id: string;
  vehicleType: "car" | "bike" | "rickshaw";
  label: string;
  offsetMs: number;
}> = [
  { id: "added-car", vehicleType: "car", label: "Car", offsetMs: partnerOffsetMs(0) },
  { id: "added-bike", vehicleType: "bike", label: "Bike", offsetMs: partnerOffsetMs(1) },
  { id: "added-rickshaw", vehicleType: "rickshaw", label: "Rickshaw", offsetMs: partnerOffsetMs(2) },
];

export function routeCamera(): { lat: number; lng: number; bearing: number } {
  const lats = ROAD.map((point) => point.lat);
  const lngs = ROAD.map((point) => point.lng);
  return {
    lat: (Math.min(...lats) + Math.max(...lats)) / 2,
    lng: (Math.min(...lngs) + Math.max(...lngs)) / 2,
    bearing: bearing(ROAD[0], ROAD[ROAD.length - 1]),
  };
}
