/**
 * Flat-top hex cells, about 320 m from centre to corner.
 * A person sees riders and drivers whose saved points fall in this cell
 * or one of the six cells that touch it.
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

function project(lat: number, lng: number, lat0: number) {
  const cos = Math.cos((lat0 * Math.PI) / 180) || 1;
  return { x: lng * 111_320 * cos, y: lat * 110_540 };
}

function unproject(x: number, y: number, lat0: number) {
  const cos = Math.cos((lat0 * Math.PI) / 180) || 1;
  return { lat: y / 110_540, lng: x / (111_320 * cos) };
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
  const { x, y } = project(lat, lng, lat);
  const q = ((2 / 3) * x) / SIZE_M;
  const r = ((-1 / 3) * x + (Math.sqrt(3) / 3) * y) / SIZE_M;
  return hexRound(q, r);
}

export function hexKey(cell: HexCell) {
  return `${cell.q},${cell.r}`;
}

export function hexNeighborhood(cell: HexCell): HexCell[] {
  return [cell, ...NEIGHBORS.map(([dq, dr]) => ({ q: cell.q + dq, r: cell.r + dr }))];
}

export function hexPolygon(cell: HexCell, lat0: number, scale = 1) {
  const size = SIZE_M * scale;
  const x = SIZE_M * (1.5 * cell.q);
  const y = SIZE_M * ((Math.sqrt(3) / 2) * cell.q + Math.sqrt(3) * cell.r);
  const ring: Array<{ lat: number; lng: number }> = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i;
    ring.push(unproject(x + size * Math.cos(angle), y + size * Math.sin(angle), lat0));
  }
  const first = ring[0];
  if (first) ring.push(first);
  return ring;
}

export type MapZone = { id: string; ring: Array<{ lat: number; lng: number }> };

/** One hex for each distinct cell the points fall in. */
export function zonesForPoints(points: readonly { lat: number; lng: number }[]): MapZone[] {
  const seen = new Map<string, HexCell>();
  for (const point of points) {
    if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
    const cell = hexCell(point.lat, point.lng);
    seen.set(hexKey(cell), cell);
  }
  const lat0 = points.find((point) => Number.isFinite(point.lat))?.lat ?? 24.86;
  return [...seen.entries()].map(([id, cell]) => ({ id, ring: hexPolygon(cell, lat0) }));
}

/**
 * Small hexes around each anchor: the cell itself and the six that touch it.
 * That is one local radius, not a wash over the city. Scale keeps a gap so
 * street names stay readable.
 */
export function zonesAround(
  points: readonly { lat: number; lng: number }[],
): MapZone[] {
  const seen = new Map<string, HexCell>();
  for (const point of points) {
    if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
    for (const cell of hexNeighborhood(hexCell(point.lat, point.lng))) {
      seen.set(hexKey(cell), cell);
    }
  }
  const lat0 = points.find((point) => Number.isFinite(point.lat))?.lat ?? 24.86;
  return [...seen.entries()].map(([id, cell]) => ({
    id,
    ring: hexPolygon(cell, lat0, 0.78),
  }));
}

function metersBetween(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const mean = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const north = (b.lat - a.lat) * 110_540;
  const east = (b.lng - a.lng) * 111_320 * (Math.cos(mean) || 1);
  return Math.hypot(north, east);
}

/**
 * One small hex about every 1.2 km along the drawn route, including the
 * start and the end. They sit apart so each stretch of the road is its own
 * area, and a route that crosses any of them can connect.
 */
export function zonesAlong(
  points: readonly { lat: number; lng: number }[],
): MapZone[] {
  const clean = points.filter(
    (point) => Number.isFinite(point.lat) && Number.isFinite(point.lng),
  );
  if (!clean.length) return [];
  const cumulative = [0];
  for (let i = 1; i < clean.length; i += 1) {
    const prev = clean[i - 1];
    const next = clean[i];
    if (!prev || !next) continue;
    cumulative.push((cumulative[i - 1] ?? 0) + metersBetween(prev, next));
  }
  const total = cumulative[cumulative.length - 1] ?? 0;
  const count = Math.min(8, Math.max(2, Math.round(total / 1200) + 1));
  const picks: Array<{ lat: number; lng: number }> = [];
  for (let step = 0; step < count; step += 1) {
    const target = count === 1 ? 0 : (total * step) / (count - 1);
    let index = 0;
    while (
      index < cumulative.length - 1 &&
      (cumulative[index + 1] ?? 0) < target
    ) {
      index += 1;
    }
    const start = clean[index];
    const end = clean[Math.min(index + 1, clean.length - 1)];
    const span = (cumulative[index + 1] ?? 0) - (cumulative[index] ?? 0);
    const t = !start || !end || span <= 1 ? 0 : (target - (cumulative[index] ?? 0)) / span;
    if (!start) continue;
    picks.push(
      end
        ? {
            lat: start.lat + (end.lat - start.lat) * t,
            lng: start.lng + (end.lng - start.lng) * t,
          }
        : start,
    );
  }
  const seen = new Map<string, HexCell>();
  for (const point of picks) {
    const cell = hexCell(point.lat, point.lng);
    seen.set(hexKey(cell), cell);
  }
  const lat0 = clean[0]?.lat ?? 24.86;
  return [...seen.entries()].map(([id, cell]) => ({
    id,
    ring: hexPolygon(cell, lat0, 0.72),
  }));
}

/** True when any point sits in the home cell or a cell that touches it. */
export function zonesTouch(
  home: { lat: number; lng: number },
  points: readonly { lat: number; lng: number }[],
) {
  const allowed = new Set(hexNeighborhood(hexCell(home.lat, home.lng)).map(hexKey));
  return points.some((point) => allowed.has(hexKey(hexCell(point.lat, point.lng))));
}
