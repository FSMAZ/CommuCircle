import type { Object3D } from 'three';

export type IndicatorMode = 'off' | 'left' | 'right' | 'hazard';

/** Glow nodes rest at scale ~0 in the GLB; we switch a lamp "on" by scaling it to 1 (emissive material on the node). */
export class LightController {
  private head: Object3D[] = [];
  private brake: Object3D[] = [];
  private indL: Object3D[] = [];
  private indR: Object3D[] = [];
  private brakeSmooth = 0;

  constructor(root: Object3D) {
    root.traverse((o) => {
      switch (o.userData?.role) {
        case 'light.head': this.head.push(o); break;
        case 'light.brake': this.brake.push(o); break;
        case 'light.indicator_l': this.indL.push(o); break;
        case 'light.indicator_r': this.indR.push(o); break;
      }
    });
  }

  get count(): number { return this.head.length + this.brake.length + this.indL.length + this.indR.length; }

  private static set(list: Object3D[], on: boolean): void {
    for (const o of list) { const s = on ? 1 : 0.0001; o.scale.set(s, s, s); }
  }

  /**
   * @param night headlights on
   * @param accel m/s^2, braking lamps when clearly decelerating (derived from speed, NOT telemetry)
   * @param indicator blink mode; 1.5 Hz, driven by `timeMs`
   */
  update(opts: { night: boolean; accel: number; speedMps: number; indicator: IndicatorMode; timeMs: number }): void {
    LightController.set(this.head, opts.night);
    const wantBrake = opts.accel < -1.2 && opts.speedMps > 0.5;
    this.brakeSmooth = wantBrake ? 1 : Math.max(0, this.brakeSmooth - 0.08);
    LightController.set(this.brake, this.brakeSmooth > 0.2);
    const blink = Math.floor(opts.timeMs / 333) % 2 === 0;
    LightController.set(this.indL, blink && (opts.indicator === 'left' || opts.indicator === 'hazard'));
    LightController.set(this.indR, blink && (opts.indicator === 'right' || opts.indicator === 'hazard'));
  }
}
