import { Object3D, Vector3, type AnimationClip } from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { LodLevel, Livery, VehicleType } from '../types';
import type { Template } from '../assets/asset-cache';
import type { SmoothedMotion } from '../tracking/movement-smoother';
import type { LiveryCache } from '../rendering/livery';

export interface RigFrameInput {
  dtMs: number;
  timeMs: number;
  night: boolean;
  motion: SmoothedMotion;
  /** derived (not telemetry); only used when the host enables it */
  indicator: 'off' | 'left' | 'right' | 'hazard';
  /** disable skeletal/clip animation (far LODs, or hidden entities) */
  animate: boolean;
}

/** Everything the renderer needs from a placeable model. */
export interface Rig {
  readonly root: Object3D;
  readonly type: VehicleType;
  readonly assetKey: string;
  readonly lod: LodLevel;
  update(f: RigFrameInput): void;
  applyLivery(l: Livery | undefined, cache: LiveryCache): void;
  copyStateFrom(other: Rig): void;
  dispose(): void;
}

export function cloneTemplate(t: Template): Object3D { return cloneSkinned(t.scene); }

export function findByRole(root: Object3D, role: string): Object3D[] {
  const out: Object3D[] = [];
  root.traverse((o) => { if (o.userData?.role === role) out.push(o); });
  return out;
}

export function findByName(root: Object3D, name: string): Object3D | undefined { return root.getObjectByName(name); }

/** Rig-space z of the front vs rear axle (average over wheels), i.e. the wheelbase. */
export function wheelbaseOf(wheels: Object3D[], root: Object3D): number {
  root.updateMatrixWorld(true);
  const p = new Vector3();
  const zs = wheels.map((w) => { w.getWorldPosition(p); return p.z; });
  if (zs.length < 2) return 1.2;
  const mid = (Math.max(...zs) + Math.min(...zs)) / 2;
  const front = zs.filter((z) => z >= mid), rear = zs.filter((z) => z < mid);
  const avg = (a: number[]) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  return Math.max(0.5, avg(front) - avg(rear));
}

export type { AnimationClip };
