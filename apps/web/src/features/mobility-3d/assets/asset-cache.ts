import type { AnimationClip, BufferGeometry, Material, Object3D, Texture } from 'three';
import type { LodLevel } from '../types';
import { AssetLoader } from './asset-loader';
import { resolveAssetKey, type ManifestModel, type MobilityManifest } from './asset-manifest';
import type { VehicleType } from '../types';

export interface Template {
  key: string;
  lod: LodLevel;
  model: ManifestModel;
  scene: Object3D;
  clips: AnimationClip[];
  lastUsed: number;
}

export interface CacheOptions { maxTemplates?: number; now?: () => number }

/**
 * Loads each (assetKey, lod) GLB exactly once (in-flight requests are de-duplicated), keeps the parsed template and
 * evicts least-recently-used templates when over budget. Instances are cloned from templates (see ModelPool), so
 * geometry/textures are shared by every vehicle of the same asset.
 */
export class AssetCache {
  private map = new Map<string, Template>();
  private inflight = new Map<string, Promise<Template>>();
  private failed = new Map<string, number>();
  private readonly maxTemplates: number;
  private readonly now: () => number;

  constructor(readonly manifest: MobilityManifest, private loader: AssetLoader, opts: CacheOptions = {}) {
    this.maxTemplates = opts.maxTemplates ?? 36;
    this.now = opts.now ?? (() => Date.now());
  }

  resolve(key: string | undefined, type: VehicleType): string { return resolveAssetKey(this.manifest, key, type); }
  model(key: string): ManifestModel { return this.manifest.models[key]; }
  private k(key: string, lod: LodLevel): string { return `${key}|${lod}`; }

  peek(key: string, lod: LodLevel): Template | undefined {
    const t = this.map.get(this.k(key, lod));
    if (t) t.lastUsed = this.now();
    return t;
  }

  /** a LOD that failed recently is not retried for 10 s (avoids hammering a broken URL every frame) */
  recentlyFailed(key: string, lod: LodLevel): boolean {
    const t = this.failed.get(this.k(key, lod));
    return t != null && this.now() - t < 10_000;
  }

  get(key: string, lod: LodLevel): Promise<Template> {
    const id = this.k(key, lod);
    const hit = this.map.get(id);
    if (hit) { hit.lastUsed = this.now(); return Promise.resolve(hit); }
    const pending = this.inflight.get(id);
    if (pending) return pending;
    const model = this.manifest.models[key];
    if (!model) return Promise.reject(new Error(`unknown asset key ${key}`));
    const p = this.loader.load(model, lod).then((gltf) => {
      const t: Template = { key, lod, model, scene: gltf.scene, clips: gltf.animations, lastUsed: this.now() };
      this.map.set(id, t); this.inflight.delete(id); this.failed.delete(id);
      this.evict();
      return t;
    }).catch((e) => { this.inflight.delete(id); this.failed.set(id, this.now()); throw e; });
    this.inflight.set(id, p);
    return p;
  }

  /** warm LOD2 first (cheap, used the most), then the others */
  prefetch(key: string, lods: LodLevel[] = [2, 1]): Promise<unknown> {
    return Promise.allSettled(lods.map((l) => this.get(key, l)));
  }

  private evict(): void {
    if (this.map.size <= this.maxTemplates) return;
    const byAge = [...this.map.entries()].sort((a, b) => a[1].lastUsed - b[1].lastUsed);
    while (this.map.size > this.maxTemplates && byAge.length) {
      const [id, t] = byAge.shift()!;
      disposeObject(t.scene);
      this.map.delete(id);
    }
  }

  get size(): number { return this.map.size; }

  dispose(): void {
    for (const t of this.map.values()) disposeObject(t.scene);
    this.map.clear(); this.inflight.clear();
  }
}

/** Free GPU resources of an object tree (geometries, materials, textures). Only for TEMPLATE trees, never clones. */
export function disposeObject(root: Object3D): void {
  const mats = new Set<Material>(); const geos = new Set<BufferGeometry>(); const texs = new Set<Texture>();
  root.traverse((o) => {
    const m = o as unknown as { geometry?: BufferGeometry; material?: Material | Material[] };
    if (m.geometry) geos.add(m.geometry);
    if (m.material) for (const mm of Array.isArray(m.material) ? m.material : [m.material]) mats.add(mm);
  });
  for (const mat of mats) {
    for (const v of Object.values(mat as unknown as Record<string, unknown>)) if (v && (v as Texture).isTexture) texs.add(v as Texture);
    mat.dispose();
  }
  for (const g of geos) g.dispose();
  for (const t of texs) t.dispose();
}
