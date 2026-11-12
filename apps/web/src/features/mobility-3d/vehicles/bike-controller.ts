import type { Object3D } from 'three';
import { WheelController } from '../animation/wheel-controller';
import { SteeringController, lateralLean } from '../animation/steering-controller';
import { LightController } from '../animation/light-controller';
import { DEG } from '../tracking/heading-converter';
import { findByRole, wheelbaseOf, type RigFrameInput } from './model-rig';
import type { TypeController } from './type-controller';

/** Wheels roll, the fork steers (bicycle model), the whole bike leans into turns about its ground line. */
export class BikeController implements TypeController {
  readonly wheels: WheelController;
  readonly steering: SteeringController;
  readonly lights: LightController;
  private lean?: Object3D;
  private leanMax: number;
  private leanAngle = 0;

  constructor(root: Object3D) {
    const wheelNodes = findByRole(root, 'wheel');
    this.wheels = new WheelController(wheelNodes.map((node) => ({ node, radius: (node.userData.radius as number) ?? 0.3 })));
    const steerNodes = findByRole(root, 'steer');
    this.steering = new SteeringController(
      steerNodes.map((node) => ({ node, maxRad: Math.min(30, (node.userData.maxDeg as number) ?? 30) * DEG })),
      wheelbaseOf(wheelNodes, root),
    );
    this.lean = findByRole(root, 'lean')[0];
    this.leanMax = Math.min(32, (this.lean?.userData.maxDeg as number) ?? 32) * DEG;
    this.lights = new LightController(root);
  }

  update(f: RigFrameInput): void {
    const m = f.motion;
    this.wheels.update(m.stepM);
    this.steering.update(f.dtMs, m.speedMps, m.yawRate);
    if (this.lean) {
      const target = lateralLean(m.speedMps, m.yawRate, this.leanMax);
      this.leanAngle += (target - this.leanAngle) * (1 - Math.exp(-f.dtMs / 180));
      this.lean.rotation.z = this.leanAngle;
    }
    this.lights.update({ night: f.night, accel: m.accel, speedMps: m.speedMps, indicator: f.indicator, timeMs: f.timeMs });
  }

  copyFrom(o: TypeController): void {
    const b = o as BikeController;
    this.wheels.copyFrom(b.wheels); this.steering.value = b.steering.value; this.leanAngle = b.leanAngle;
    if (this.lean) this.lean.rotation.z = this.leanAngle;
  }
}
