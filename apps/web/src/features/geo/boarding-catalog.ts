import type { BoardingPoint } from "@/features/geo/boarding-points-api";
import type { ViewportBbox } from "@/features/geo/cluster-stops";

/** ~700 m grid cells — fast viewport queries over 1000+ stops. */
const CELL = 0.006;

function cellKey(lat: number, lng: number) {
  return `${Math.floor(lat / CELL)}:${Math.floor(lng / CELL)}`;
}

/**
 * In-memory Karachi boarding catalog with spatial indexing.
 * Only points inside the current map frame are considered for pins.
 */
export class BoardingCatalog {
  readonly size: number;
  private readonly byId = new Map<string, BoardingPoint>();
  private readonly cells = new Map<string, BoardingPoint[]>();

  constructor(points: Iterable<BoardingPoint>) {
    let n = 0;
    for (const p of points) {
      n += 1;
      this.byId.set(p.id, p);
      const k = cellKey(p.lat, p.lng);
      const bucket = this.cells.get(k);
      if (bucket) bucket.push(p);
      else this.cells.set(k, [p]);
    }
    this.size = n;
  }

  get(id: string): BoardingPoint | undefined {
    return this.byId.get(id);
  }

  /** All stops whose grid cell intersects the viewport bbox. */
  queryViewport(bbox: ViewportBbox): BoardingPoint[] {
    const latMin = Math.floor(bbox.minLat / CELL);
    const latMax = Math.floor(bbox.maxLat / CELL);
    const lngMin = Math.floor(bbox.minLng / CELL);
    const lngMax = Math.floor(bbox.maxLng / CELL);
    const out: BoardingPoint[] = [];

    for (let la = latMin; la <= latMax; la += 1) {
      for (let ln = lngMin; ln <= lngMax; ln += 1) {
        const bucket = this.cells.get(`${la}:${ln}`);
        if (!bucket) continue;
        for (const p of bucket) {
          if (
            p.lat >= bbox.minLat &&
            p.lat <= bbox.maxLat &&
            p.lng >= bbox.minLng &&
            p.lng <= bbox.maxLng
          ) {
            out.push(p);
          }
        }
      }
    }
    return out;
  }
}
