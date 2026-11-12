import type { LodLevel, VehicleType } from '../types';

export interface ManifestClip { loop?: boolean; duration?: number; referenceSpeedMps?: number; note?: string }

export interface ManifestModel {
  type: VehicleType;
  variant?: string;
  alias?: string;
  /** "0" | "1" | "2" -> site-absolute URL (prefix with the loader's baseUrl for CDNs / basePath) */
  lod: Record<string, string>;
  animations: string[];
  clips: Record<string, ManifestClip>;
  lights?: Record<string, string[]>;
  overrideMaterials: string[];
  dimensions: { length: number; width: number; height: number };
  referenceLengthM: number;
  wheelRadius?: number | null;
  maxSteerDeg?: number | null;
  forwardAxis: '+Z';
  upAxis: '+Y';
  units: 'meters';
}

export interface LodPolicy {
  metric: 'apparentLengthPx';
  lod0MinPx: number;
  lod1MinPx: number;
  lod2MinPx: number;
  belowMin: 'instanced-marker';
  hysteresis: number;
}

export interface MobilityManifest {
  version: string;
  contract: Record<string, string>;
  brand: { green: string; deepGreen: string; yellow: string };
  lodPolicy: LodPolicy;
  models: Record<string, ManifestModel>;
}

export const DEFAULT_KEYS: Record<VehicleType, string> = {
  bike: 'bike.default', car: 'car.default', rickshaw: 'rickshaw.default', pedestrian: 'pedestrian.default',
};

/** Unknown/forbidden asset keys never break rendering: they fall back to `<type>.default`. */
export function resolveAssetKey(manifest: MobilityManifest, key: string | undefined, type: VehicleType): string {
  if (key && manifest.models[key] && manifest.models[key].type === type) return key;
  const d = DEFAULT_KEYS[type];
  if (manifest.models[d]) return d;
  const first = Object.keys(manifest.models).find((k) => manifest.models[k].type === type);
  if (!first) throw new Error(`mobility manifest has no model for type "${type}"`);
  return first;
}

export function lodUrl(model: ManifestModel, lod: LodLevel): string {
  const u = model.lod[String(lod)];
  if (!u) throw new Error(`manifest entry has no LOD${lod}`);
  return u;
}

/** Size used for apparent-pixel LOD decisions: length for vehicles, height for pedestrians (seen mostly standing). */
export function referenceSizeM(model: ManifestModel): number {
  return model.type === 'pedestrian' ? model.dimensions.height : model.referenceLengthM;
}

export function validateManifest(m: unknown): MobilityManifest {
  const mm = m as MobilityManifest;
  if (!mm || typeof mm !== 'object' || !mm.models || !mm.lodPolicy) throw new Error('invalid mobility manifest');
  for (const [k, v] of Object.entries(mm.models)) {
    for (const l of ['0', '1', '2']) if (!v.lod?.[l]) throw new Error(`manifest model ${k} is missing LOD${l}`);
    if (v.forwardAxis !== '+Z' || v.upAxis !== '+Y') throw new Error(`manifest model ${k} violates the axis contract`);
  }
  return mm;
}

export async function fetchManifest(url: string, fetchImpl: typeof fetch = fetch): Promise<MobilityManifest> {
  const res = await fetchImpl(url, { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`manifest HTTP ${res.status}`);
  return validateManifest(await res.json());
}
