import type { LngLat } from '../types';
import { haversineMetres } from '../tracking/gps-to-world';

export interface Bounds { west: number; south: number; east: number; north: number }

/**
 * Client-side narrowing only. Authorisation (who you may see at all) is enforced by the server and by
 * LocationStream.setAuthorizedEntities; this module can only HIDE more, never reveal more.
 */
export interface VisibilityOptions {
  /** extra margin around the viewport, as a fraction of its size, so vehicles don't pop in at the edge */
  viewportMargin: number;
  /** if set, entities farther than this many metres from `center` are hidden */
  radiusM: number | null;
}

export const DEFAULT_VISIBILITY: VisibilityOptions = { viewportMargin: 0.25, radiusM: null };

export function expandBounds(b: Bounds, frac: number): Bounds {
  const w = (b.east - b.west) * frac, h = (b.north - b.south) * frac;
  return { west: b.west - w, east: b.east + w, south: b.south - h, north: b.north + h };
}

export function inBounds(p: LngLat, b: Bounds): boolean {
  const lngOk = b.west <= b.east ? p.lng >= b.west && p.lng <= b.east : p.lng >= b.west || p.lng <= b.east; // antimeridian
  return lngOk && p.lat >= b.south && p.lat <= b.north;
}

export class VisibilityFilter {
  private bounds: Bounds | null = null;
  private center: LngLat | null = null;
  constructor(public opts: VisibilityOptions = DEFAULT_VISIBILITY) {}

  setViewport(b: Bounds, center: LngLat): void {
    this.bounds = expandBounds(b, this.opts.viewportMargin);
    this.center = center;
  }

  isVisible(p: LngLat): boolean {
    if (!this.bounds) return true;
    if (!inBounds(p, this.bounds)) return false;
    if (this.opts.radiusM != null && this.center && haversineMetres(this.center, p) > this.opts.radiusM) return false;
    return true;
  }
}
