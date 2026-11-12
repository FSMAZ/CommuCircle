import type { Object3D } from 'three';

export interface WheelSpec { node: Object3D; radius: number }
const TAU = Math.PI * 2;

/** Rolls wheels about their local X axis (positive RotX = forward roll in the asset contract). */
export class WheelController {
  private angles: number[];
  constructor(private wheels: WheelSpec[]) { this.angles = wheels.map(() => 0); }

  /** @param stepM metres travelled this frame (smoothed speed * dt). Each wheel uses its own radius. */
  update(stepM: number): void {
    for (let i = 0; i < this.wheels.length; i++) {
      const w = this.wheels[i];
      this.angles[i] = (this.angles[i] + stepM / Math.max(0.05, w.radius)) % TAU;
      w.node.rotation.x = this.angles[i];
    }
  }

  copyFrom(o: WheelController): void {
    this.angles = this.wheels.map((_, i) => o.angles[i] ?? o.angles[0] ?? 0);
    this.wheels.forEach((w, i) => { w.node.rotation.x = this.angles[i]; });
  }
}
