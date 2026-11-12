import type { Object3D } from 'three';
import type { Livery, LodLevel, VehicleType } from '../types';
import type { Template } from '../assets/asset-cache';
import { AnimationManager } from '../animation/animation-manager';
import type { LiveryCache } from '../rendering/livery';
import { BikeController } from './bike-controller';
import { CarController } from './car-controller';
import { RickshawController } from './rickshaw-controller';
import { cloneTemplate, type Rig, type RigFrameInput } from './model-rig';
import type { TypeController } from './type-controller';

/**
 * A placeable bike/car/rickshaw. Wheels, steering, lean and lamps are driven procedurally from GPS motion;
 * the only clip played is `idle` (body vibration) while stopped.
 */
export class VehicleInstance implements Rig {
  readonly root: Object3D;
  readonly type: VehicleType;
  readonly assetKey: string;
  readonly lod: LodLevel;
  readonly controller: TypeController;
  private anim?: AnimationManager;

  constructor(template: Template, type: Exclude<VehicleType, 'pedestrian'>) {
    this.root = cloneTemplate(template);
    this.type = type; this.assetKey = template.key; this.lod = template.lod;
    this.controller = type === 'bike' ? new BikeController(this.root) : type === 'car' ? new CarController(this.root) : new RickshawController(this.root);
    if (template.lod <= 1 && template.clips.some((c) => c.name === 'idle')) {
      this.anim = new AnimationManager(this.root, template.clips.filter((c) => c.name === 'idle'));
    }
  }

  update(f: RigFrameInput): void {
    this.controller.update(f);
    if (this.anim) {
      if (f.animate && f.motion.speedMps < 0.3) this.anim.play('idle', 0.3);
      else if (this.anim.playing) this.anim.stopAll(0.2);
      this.anim.update(f.dtMs / 1000);
    }
  }

  applyLivery(l: Livery | undefined, cache: LiveryCache): void { cache.apply(this.root, l); }

  copyStateFrom(o: Rig): void { if (o instanceof VehicleInstance) this.controller.copyFrom(o.controller); }

  dispose(): void { this.anim?.dispose(); this.root.removeFromParent(); }
}
