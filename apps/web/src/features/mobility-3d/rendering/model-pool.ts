import type { LodLevel, VehicleType } from '../types';
import type { AssetCache } from '../assets/asset-cache';
import { createRig } from '../vehicles/vehicle-factory';
import type { Rig } from '../vehicles/model-rig';

/** Re-uses cloned rigs (cloning a skinned mesh costs a few ms, so we avoid it every time an entity changes LOD). */
export class ModelPool {
  private free = new Map<string, Rig[]>();
  created = 0;
  reused = 0;

  constructor(private cache: AssetCache, private maxFreePerKey = 6) {}

  private k(key: string, lod: LodLevel): string { return `${key}|${lod}`; }

  /** synchronous: returns null if the template is not loaded yet (caller triggers cache.get and tries again) */
  tryAcquire(key: string, lod: LodLevel, type: VehicleType): Rig | null {
    const list = this.free.get(this.k(key, lod));
    const hit = list?.pop();
    if (hit) { hit.root.visible = true; this.reused++; return hit; }
    const t = this.cache.peek(key, lod);
    if (!t) return null;
    this.created++;
    return createRig(t, type);
  }

  release(rig: Rig): void {
    rig.root.removeFromParent();
    rig.root.visible = false;
    const id = this.k(rig.assetKey, rig.lod);
    let list = this.free.get(id);
    if (!list) this.free.set(id, (list = []));
    if (list.length >= this.maxFreePerKey) { rig.dispose(); return; }
    list.push(rig);
  }

  get freeCount(): number { let n = 0; for (const l of this.free.values()) n += l.length; return n; }

  dispose(): void {
    for (const l of this.free.values()) for (const r of l) r.dispose();
    this.free.clear();
  }
}
