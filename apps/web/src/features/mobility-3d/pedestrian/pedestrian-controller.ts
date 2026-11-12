import type { Object3D } from 'three';
import type { Livery, LodLevel } from '../types';
import type { Template } from '../assets/asset-cache';
import type { LiveryCache } from '../rendering/livery';
import { cloneTemplate, type Rig, type RigFrameInput } from '../vehicles/model-rig';
import { PedestrianAnimation, type GaitReference } from './pedestrian-animation';

/** Skinned pedestrian: idle/walk/run clips selected from smoothed speed. Heading is applied by the renderer. */
export class PedestrianController implements Rig {
  readonly root: Object3D;
  readonly type = 'pedestrian' as const;
  readonly assetKey: string;
  readonly lod: LodLevel;
  private anim: PedestrianAnimation;

  constructor(template: Template) {
    this.root = cloneTemplate(template);
    this.assetKey = template.key; this.lod = template.lod;
    const clips = template.model.clips;
    const ref: GaitReference = { walkRefMps: clips.walk?.referenceSpeedMps ?? 1.592, runRefMps: clips.run?.referenceSpeedMps ?? 4.038 };
    this.anim = new PedestrianAnimation(this.root, template.clips, ref);
  }

  update(f: RigFrameInput): void { this.anim.update(f.dtMs / 1000, f.motion.speedMps); }
  applyLivery(_l: Livery | undefined, _c: LiveryCache): void { /* pedestrians keep their own clothing materials */ }
  copyStateFrom(o: Rig): void { if (o instanceof PedestrianController) this.anim.copyFrom(o.anim); }

  dispose(): void {
    this.anim.dispose();
    this.root.traverse((o) => { const sm = o as unknown as { isSkinnedMesh?: boolean; skeleton?: { dispose(): void } }; if (sm.isSkinnedMesh) sm.skeleton?.dispose(); });
    this.root.removeFromParent();
  }
}
