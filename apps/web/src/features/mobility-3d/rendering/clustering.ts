export interface ScreenPoint { id: string; x: number; y: number }
export interface Cluster { x: number; y: number; ids: string[] }

/** Grid clustering in screen space (cheap, stable, no dependencies). Singletons come back as clusters of one. */
export function clusterScreenPoints(points: ScreenPoint[], cellPx: number): Cluster[] {
  const cells = new Map<string, { sx: number; sy: number; ids: string[] }>();
  for (const p of points) {
    const key = `${Math.floor(p.x / cellPx)}:${Math.floor(p.y / cellPx)}`;
    let c = cells.get(key);
    if (!c) cells.set(key, (c = { sx: 0, sy: 0, ids: [] }));
    c.sx += p.x; c.sy += p.y; c.ids.push(p.id);
  }
  return [...cells.values()].map((c) => ({ x: c.sx / c.ids.length, y: c.sy / c.ids.length, ids: c.ids }));
}
