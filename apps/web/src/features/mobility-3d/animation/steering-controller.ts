import type { Object3D } from 'three';
import { DEG } from '../tracking/heading-converter';

export interface SteerSpec { node: Object3D; maxRad: number }

/**
 * Kinematic (bicycle-model) steering from the measured yaw rate: delta = atan(L * omega / v).
 * Positive = LEFT (positive RotY in the asset contract). Smoothed so GPS noise doesn't twitch the wheels.
 */
export class SteeringController {
  private angle = 0;
  constructor(private steers: SteerSpec[], private wheelbase: number, private tauMs = 140) {}
  get value(): number { return this.angle; }
  /** setting the value also poses the nodes immediately (used when swapping LOD so there is no one-frame pop) */
  set value(a: number) {
    this.angle = a;
    for (const s of this.steers) s.node.rotation.y = Math.max(-s.maxRad, Math.min(s.maxRad, a));
  }

  update(dtMs: number, speedMps: number, yawRate: number): void {
    let target = 0;
    if (speedMps > 0.6) target = Math.atan((this.wheelbase * yawRate) / speedMps);
    const max = this.steers[0]?.maxRad ?? 30 * DEG;
    target = Math.max(-max, Math.min(max, target));
    const k = 1 - Math.exp(-dtMs / this.tauMs);
    this.angle += (target - this.angle) * k;
    for (const s of this.steers) s.node.rotation.y = Math.max(-s.maxRad, Math.min(s.maxRad, this.angle));
  }
}

export function lateralLean(speedMps: number, yawRate: number, maxRad: number, g = 9.81): number {
  // left turn (yawRate>0) leans LEFT; positive roll about +Z leans RIGHT, hence the minus sign
  const a = -Math.atan((speedMps * yawRate) / g);
  return Math.max(-maxRad, Math.min(maxRad, a));
}
