import {
  getCity,
  getCityArea,
  type CityArea,
} from "@/features/onboarding/pakistan-geo";

export type RouteStop = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  /** start | via | end */
  role: "start" | "via" | "end";
};

const MAX_VIA = 10;

function dist2(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const dy = a.lat - b.lat;
  const dx = (a.lng - b.lng) * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  return dy * dy + dx * dx;
}

function projectT(
  start: { lat: number; lng: number },
  end: { lat: number; lng: number },
  p: { lat: number; lng: number },
) {
  const vx = end.lng - start.lng;
  const vy = end.lat - start.lat;
  const wx = p.lng - start.lng;
  const wy = p.lat - start.lat;
  const len2 = vx * vx + vy * vy;
  if (len2 < 1e-12) return 0;
  return (wx * vx + wy * vy) / len2;
}

function distToSegment(
  start: { lat: number; lng: number },
  end: { lat: number; lng: number },
  p: { lat: number; lng: number },
) {
  const t = Math.max(0, Math.min(1, projectT(start, end, p)));
  const proj = {
    lat: start.lat + (end.lat - start.lat) * t,
    lng: start.lng + (end.lng - start.lng) * t,
  };
  return { t, d2: dist2(p, proj) };
}

/**
 * Build a commute corridor: start → up to 10 intermediate area stops → end.
 * Stops are other city areas that sit along the straight corridor.
 */
export function buildRouteStops(
  cityId: string,
  startId: string,
  endId: string,
): RouteStop[] {
  const city = getCity(cityId);
  const start = getCityArea(cityId, startId);
  const end = getCityArea(cityId, endId);
  if (!city || !start || !end || start.id === end.id) return [];

  const span = Math.sqrt(dist2(start, end));
  const corridorWidth = Math.max(span * 0.35, 0.012);

  const candidates = city.areas
    .filter((a) => a.id !== start.id && a.id !== end.id)
    .map((area) => {
      const { t, d2 } = distToSegment(start, end, area);
      return { area, t, d2 };
    })
    .filter((c) => c.t > 0.08 && c.t < 0.92 && Math.sqrt(c.d2) <= corridorWidth)
    .sort((a, b) => a.d2 - b.d2 || a.t - b.t);

  // Greedy pick along the corridor, spaced out
  const picked: Array<{ area: CityArea; t: number }> = [];
  for (const c of candidates) {
    if (picked.length >= MAX_VIA) break;
    const tooClose = picked.some(
      (p) => Math.abs(p.t - c.t) < 0.07 || dist2(p.area, c.area) < 0.00005,
    );
    if (tooClose) continue;
    picked.push({ area: c.area, t: c.t });
  }

  picked.sort((a, b) => a.t - b.t);

  // If few geographic hits, sample evenly along the line from remaining areas
  if (picked.length < Math.min(4, city.areas.length - 2)) {
    const need = Math.min(MAX_VIA, Math.max(4, Math.floor(city.areas.length / 4)));
    for (let i = 1; i <= need && picked.length < MAX_VIA; i++) {
      const t = i / (need + 1);
      const target = {
        lat: start.lat + (end.lat - start.lat) * t,
        lng: start.lng + (end.lng - start.lng) * t,
      };
      const nearest = city.areas
        .filter(
          (a) =>
            a.id !== start.id &&
            a.id !== end.id &&
            !picked.some((p) => p.area.id === a.id),
        )
        .map((area) => ({ area, d2: dist2(area, target), t }))
        .sort((x, y) => x.d2 - y.d2)[0];
      if (nearest && nearest.d2 < corridorWidth * corridorWidth * 4) {
        picked.push({ area: nearest.area, t });
      }
    }
    picked.sort((a, b) => a.t - b.t);
  }

  const vias = picked.slice(0, MAX_VIA);

  return [
    {
      id: start.id,
      name: start.name,
      lat: start.lat,
      lng: start.lng,
      role: "start",
    },
    ...vias.map((v) => ({
      id: v.area.id,
      name: v.area.name,
      lat: v.area.lat,
      lng: v.area.lng,
      role: "via" as const,
    })),
    {
      id: end.id,
      name: end.name,
      lat: end.lat,
      lng: end.lng,
      role: "end",
    },
  ];
}

export function activePath(
  allStops: RouteStop[],
  enabledViaIds: Set<string>,
): RouteStop[] {
  return allStops.filter(
    (s) => s.role !== "via" || enabledViaIds.has(s.id),
  );
}
