import type { RigFrameInput } from './model-rig';

/** Per-vehicle-type behaviour plugged into a VehicleInstance. */
export interface TypeController {
  update(f: RigFrameInput): void;
  copyFrom(other: TypeController): void;
}
