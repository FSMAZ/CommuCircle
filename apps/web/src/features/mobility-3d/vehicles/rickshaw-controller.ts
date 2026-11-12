import type { Object3D } from 'three';
import { WheelController } from '../animation/wheel-controller';
import { SteeringController } from '../animation/steering-controller';
import { LightController } from '../animation/light-controller';
import { DEG } from '../tracking/heading-converter';
import { findByRole, wheelbaseOf, type RigFrameInput } from './model-rig';
import type { TypeController } from './type-controller';

/** Three-wheeler: single steered front wheel (handlebar), two rear wheels, no lean. */
export class RickshawController implements TypeController {
  readonly wheels: WheelController;
  readonly steering: SteeringController;
  readonly lights: LightController;

  constructor(root: Object3D) {
    const wheelNodes = findByRole(root, 'wheel');
    this.wheels = new WheelController(wheelNodes.map((node) => ({ node, radius: (node.userData.radius as number) ?? 0.235 })));
    const steerNodes = findByRole(root, 'steer');
    this.steering = new SteeringController(
      steerNodes.map((node) => ({ node, maxRad: Math.min(30, (node.userData.maxDeg as number) ?? 30) * DEG })),
      wheelbaseOf(wheelNodes, root),
    );
    this.lights = new LightController(root);
  }

  update(f: RigFrameInput): void {
    const m = f.motion;
    this.wheels.update(m.stepM);
    this.steering.update(f.dtMs, m.speedMps, m.yawRate);
    this.lights.update({ night: f.night, accel: m.accel, speedMps: m.speedMps, indicator: f.indicator, timeMs: f.timeMs });
  }

  copyFrom(o: TypeController): void {
    const r = o as RickshawController;
    this.wheels.copyFrom(r.wheels); this.steering.value = r.steering.value;
  }
}
