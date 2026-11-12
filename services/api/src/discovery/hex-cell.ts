/**
 * Same hex grid as the web map (`features/map/hex-cell.ts`).
 * Kept here so discovery can filter without importing the web app.
 */

export type HexCell = { q: number; r: number };

const SIZE_M = 320;

const NEIGHBORS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

function project(lat: number, lng: number) {
  const cos = Math.cos((lat * Math.PI) / 180) || 1;
  return { x: lng * 111_320 * cos, y: lat * 110_540 };
}

function hexRound(q: number, r: number): HexCell {
  const s = -q - r;
  let rq = Math.round(q);
  let rr = Math.round(r);
  let rs = Math.round(s);
  const dq = Math.abs(rq - q);
  const dr = Math.abs(rr - r);
  const ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs;
  else if (dr > ds) rr = -rq - rs;
  return { q: rq, r: rr };
}

export function hexCell(lat: number, lng: number): HexCell {
  const { x, y } = project(lat, lng);
  const q = ((2 / 3) * x) / SIZE_M;
  const r = ((-1 / 3) * x + (Math.sqrt(3) / 3) * y) / SIZE_M;
  return hexRound(q, r);
}

export function hexKey(cell: HexCell) {
  return `${cell.q},${cell.r}`;
}

/** A route point that sits in a hex on the corridor, or a hex that touches one. */
export function pinOnCorridor(
  corridor: readonly { lat: number; lng: number }[],
  points: readonly { lat: number; lng: number }[],
) {
  let best: { lat: number; lng: number } | null = null;
  let bestD = Infinity;
  for (const sample of corridor) {
    const origin = hexCell(sample.lat, sample.lng);
    const allowed = new Set<string>([
      hexKey(origin),
      ...NEIGHBORS.map(([dq, dr]) => hexKey({ q: origin.q + dq, r: origin.r + dr })),
    ]);
    for (const point of points) {
      if (!allowed.has(hexKey(hexCell(point.lat, point.lng)))) continue;
      const dLat = point.lat - sample.lat;
      const dLng = point.lng - sample.lng;
      const dist = dLat * dLat + dLng * dLng;
      if (dist < bestD) {
        best = point;
        bestD = dist;
      }
    }
  }
  return best;
}

/** A route point that sits inside one of the anchor radii, nearest that anchor. */
export function pinInArea(
  anchors: readonly { lat: number; lng: number }[],
  points: readonly { lat: number; lng: number }[],
) {
  for (const anchor of anchors) {
    const origin = hexCell(anchor.lat, anchor.lng);
    const allowed = new Set<string>([
      hexKey(origin),
      ...NEIGHBORS.map(([dq, dr]) => hexKey({ q: origin.q + dq, r: origin.r + dr })),
    ]);
    let best: { lat: number; lng: number } | null = null;
    let bestD = Infinity;
    for (const point of points) {
      if (!allowed.has(hexKey(hexCell(point.lat, point.lng)))) continue;
      const dLat = point.lat - anchor.lat;
      const dLng = point.lng - anchor.lng;
      const dist = dLat * dLat + dLng * dLng;
      if (dist < bestD) {
        best = point;
        bestD = dist;
      }
    }
    if (best) return best;
  }
  return null;
}

export function zonesTouch(
  home: { lat: number; lng: number },
  points: readonly { lat: number; lng: number }[],
) {
  const origin = hexCell(home.lat, home.lng);
  const allowed = new Set<string>([
    hexKey(origin),
    ...NEIGHBORS.map(([dq, dr]) => hexKey({ q: origin.q + dq, r: origin.r + dr })),
  ]);
  return points.some((point) => allowed.has(hexKey(hexCell(point.lat, point.lng))));
}
