import { haversineMeters } from "./geo";

/** Area-level display of a captain home or destination. Stops stay exact. */
const FUZZ_MIN_M = 120;
const FUZZ_SPAN_M = 150;

function hashSalt(salt: string) {
  let h = 2166136261;
  for (let i = 0; i < salt.length; i += 1) {
    h = Math.imul(h ^ salt.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

/**
 * A stable point within 300 m of the real coordinate. The same salt always
 * returns the same point, and it is never the original coordinate.
 */
export function fuzzAreaPoint(point: { lat: number; lng: number }, salt: string) {
  const h = hashSalt(salt);
  const angle = ((h % 3600) / 3600) * Math.PI * 2;
  const meters = FUZZ_MIN_M + (h % FUZZ_SPAN_M);
  const dLat = (meters * Math.cos(angle)) / 111_320;
  const cos = Math.cos((point.lat * Math.PI) / 180) || 1;
  const dLng = (meters * Math.sin(angle)) / (111_320 * cos);
  return { lat: point.lat + dLat, lng: point.lng + dLng };
}

export type PreviewStop = {
  id: string;
  kind: string;
  address: string;
  lat: number;
  lng: number;
  arrivalTime: string | null;
  sequence: number;
};

export type AlightPreview = {
  address: string;
  lat: number | null;
  lng: number | null;
  kind: "stop" | "end";
  arrivalTime: string | null;
};

/**
 * Which public point on the saved journey is nearest the rider's destination.
 * Display only. It does not change the match score.
 * The route's own end is returned without coordinates, because that pin is
 * shown as an area, and the stored polyline already ends there.
 */
export function chooseAlight(input: {
  stops: readonly PreviewStop[];
  destinationAddress: string;
  destination: { lat: number; lng: number };
  riderDestination: { lat: number; lng: number };
  board: { lat: number; lng: number };
}): AlightPreview {
  const sameAsBoard = (point: { lat: number; lng: number }) =>
    haversineMeters(point, input.board) < 40;

  const candidates: Array<{
    address: string;
    lat: number;
    lng: number;
    arrivalTime: string | null;
    end: boolean;
  }> = [
    ...input.stops.map((stop) => ({
      address: stop.address,
      lat: stop.lat,
      lng: stop.lng,
      arrivalTime: stop.arrivalTime,
      end: false,
    })),
    {
      address: input.destinationAddress,
      lat: input.destination.lat,
      lng: input.destination.lng,
      arrivalTime: null,
      end: true,
    },
  ];

  const usable = candidates.filter((candidate) => !sameAsBoard(candidate));
  const pool = usable.length ? usable : candidates.filter((candidate) => candidate.end);
  let best = pool[0];
  if (!best) {
    return {
      address: input.destinationAddress,
      lat: null,
      lng: null,
      kind: "end",
      arrivalTime: null,
    };
  }
  let bestMeters = haversineMeters(best, input.riderDestination);
  for (const candidate of pool.slice(1)) {
    const meters = haversineMeters(candidate, input.riderDestination);
    if (meters < bestMeters) {
      best = candidate;
      bestMeters = meters;
    }
  }
  if (best.end) {
    return {
      address: best.address,
      lat: null,
      lng: null,
      kind: "end",
      arrivalTime: null,
    };
  }
  return {
    address: best.address,
    lat: best.lat,
    lng: best.lng,
    kind: "stop",
    arrivalTime: best.arrivalTime,
  };
}
