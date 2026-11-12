import type { Object3D } from 'three';
import { WheelController } from '../animation/wheel-controller';
import { SteeringController } from '../animation/steering-controller';
import { LightController } from '../animation/light-controller';
import { DEG } from '../tracking/heading-converter';
import { findByRole, wheelbaseOf, type RigFrameInput } from './model-rig';
import type { TypeController } from './type-controller';

/** Four rolling wheels, front pair steers (same angle: Ackermann toe is not modelled), steering wheel follows. */
export class CarController implements TypeController {
  readonly wheels: WheelController;
  readonly steering: SteeringController;
  readonly lights: LightController;
  private steeringWheel?: Object3D;

  constructor(root: Object3D) {
    const wheelNodes = findByRole(root, 'wheel');
    this.wheels = new WheelController(wheelNodes.map((node) => ({ node, radius: (node.userData.radius as number) ?? 0.33 })));
    const steerNodes = findByRole(root, 'steer');
    this.steering = new SteeringController(
      steerNodes.map((node) => ({ node, maxRad: Math.min(30, (node.userData.maxDeg as number) ?? 30) * DEG })),
      wheelbaseOf(wheelNodes, root),
    );
    this.steeringWheel = findByRole(root, 'steering_wheel')[0];
    this.lights = new LightController(root);
  }

  update(f: RigFrameInput): void {
    const m = f.motion;
    this.wheels.update(m.stepM);
    this.steering.update(f.dtMs, m.speedMps, m.yawRate);
    // left turn = counter-clockwise for the driver = negative rotation about +Z (forward). Ratio ~12:1 on the wheel angle.
    if (this.steeringWheel) this.steeringWheel.rotation.z = -this.steering.value * 12;
    this.lights.update({ night: f.night, accel: m.accel, speedMps: m.speedMps, indicator: f.indicator, timeMs: f.timeMs });
  }

  copyFrom(o: TypeController): void {
    const c = o as CarController;
    this.wheels.copyFrom(c.wheels); this.steering.value = c.steering.value;
    if (this.steeringWheel) this.steeringWheel.rotation.z = -this.steering.value * 12;
  }
}
