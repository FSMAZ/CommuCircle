import type { LodChoice, LodLevel } from '../types';
import type { LodPolicy } from '../assets/asset-manifest';
import { metresPerPixel } from '../tracking/gps-to-world';

export const DEFAULT_LOD_POLICY: LodPolicy = {
  metric: 'apparentLengthPx', lod0MinPx: 110, lod1MinPx: 40, lod2MinPx: 10, belowMin: 'instanced-marker', hysteresis: 0.15,
};

/**
 * Choose a LOD from the on-screen size (px) of the entity's reference length.
 * Hysteresis: to move to a *higher* detail level the size must exceed the threshold by +h, to drop to a lower one it
 * must fall below it by -h. This stops models flickering between LODs when the camera sits near a threshold.
 */
export function pickLod(displayPx: number, current: LodChoice | null, policy: LodPolicy = DEFAULT_LOD_POLICY): LodChoice {
  const h = policy.hysteresis;
  const thr: Array<[LodChoice, number]> = [[0, policy.lod0MinPx], [1, policy.lod1MinPx], [2, policy.lod2MinPx]];
  const rank = (c: LodChoice): number => (c === 'marker' ? 3 : c); // higher rank = lower detail
  let raw: LodChoice = 'marker';
  for (const [lod, min] of thr) {
    // when already at this level or a more detailed one, allow dropping a bit below the threshold
    let eff = min;
    if (current != null) eff = rank(current) <= rank(lod) ? min * (1 - h) : min * (1 + h);
    if (displayPx >= eff) { raw = lod; break; }
  }
  return raw;
}

export interface SizeDecision {
  /** extra scale applied on top of true size so far-away vehicles stay legible */
  scale: number;
  /** on-screen size of the reference length after scaling */
  displayPx: number;
  /** true on-screen size without any exaggeration */
  naturalPx: number;
}

export interface SizingOptions {
  /** vehicles are enlarged until they are at least this long on screen */
  minPx: number;
  /** never enlarge more than this (otherwise a car at zoom 12 would be a skyscraper) */
  maxScale: number;
}
export const DEFAULT_SIZING: SizingOptions = { minPx: 22, maxScale: 5 };

export function decideSize(referenceM: number, lat: number, zoom: number, o: SizingOptions = DEFAULT_SIZING): SizeDecision {
  const mpp = metresPerPixel(lat, zoom);
  const naturalPx = referenceM / mpp;
  const scale = naturalPx >= o.minPx ? 1 : Math.min(o.maxScale, o.minPx / Math.max(naturalPx, 1e-6));
  return { scale, displayPx: naturalPx * scale, naturalPx };
}

/** Which entities get full models when there are more candidates than `maxModels` (largest on screen first). */
export function selectModelBudget<T extends { id: string; displayPx: number }>(cands: T[], maxModels: number): { models: T[]; markers: T[] } {
  if (cands.length <= maxModels) return { models: cands, markers: [] };
  const sorted = [...cands].sort((a, b) => b.displayPx - a.displayPx || (a.id < b.id ? -1 : 1));
  return { models: sorted.slice(0, maxModels), markers: sorted.slice(maxModels) };
}

export type { LodLevel };
