import { Color, type Material, type Mesh, type MeshStandardMaterial, type Object3D } from 'three';
import type { Livery } from '../types';

const SLOT: Record<string, keyof Livery> = { MAT_body: 'body', MAT_accent: 'accent' };

/** Per-colour cloned materials shared by every instance with the same livery (so 200 green cars = 1 material). */
export class LiveryCache {
  private cache = new Map<string, MeshStandardMaterial>();

  get(base: Material, hex: string): MeshStandardMaterial {
    const key = `${base.uuid}|${hex.toLowerCase()}`;
    let m = this.cache.get(key);
    if (!m) {
      m = (base as MeshStandardMaterial).clone();
      m.color = new Color(hex);            // Color(hex) converts sRGB -> linear (ColorManagement on)
      m.name = base.name;
      this.cache.set(key, m);
    }
    return m;
  }

  /** Apply (or, when `livery` is empty, revert) the override on every mesh named MAT_body / MAT_accent. */
  apply(root: Object3D, livery: Livery | undefined): void {
    root.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh || Array.isArray(mesh.material)) return;
      const orig = (mesh.userData.__origMaterial as Material | undefined) ?? mesh.material;
      const slot = SLOT[orig.name];
      const hex = slot ? livery?.[slot] : undefined;
      if (hex && /^#[0-9a-fA-F]{6}$/.test(hex)) {
        mesh.userData.__origMaterial = orig;
        mesh.material = this.get(orig, hex);
      } else if (mesh.userData.__origMaterial) {
        mesh.material = mesh.userData.__origMaterial as Material;
      }
    });
  }

  dispose(): void { for (const m of this.cache.values()) m.dispose(); this.cache.clear(); }
}
