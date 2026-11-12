import type { AnimationClip, Object3D } from 'three';
import { AnimationManager } from '../animation/animation-manager';

export interface GaitReference { walkRefMps: number; runRefMps: number }
export const DEFAULT_GAIT: GaitReference = { walkRefMps: 1.592, runRefMps: 4.038 };

export type Gait = 'idle' | 'walk' | 'run';

/** Gait selection with hysteresis (so a speed hovering at a threshold does not flip clips every frame). */
export function chooseGait(speed: number, current: Gait): Gait {
  const idleUp = 0.45, idleDown = 0.3, runUp = 2.9, runDown = 2.5;
  if (current === 'idle') return speed > idleUp ? (speed > runUp ? 'run' : 'walk') : 'idle';
  if (current === 'walk') return speed < idleDown ? 'idle' : speed > runUp ? 'run' : 'walk';
  return speed < runDown ? (speed < idleDown ? 'idle' : 'walk') : 'run';
}

/** Clip speed so that feet do not skate: timeScale = speed / the clip's measured reference speed. */
export function gaitTimeScale(gait: Gait, speed: number, ref: GaitReference = DEFAULT_GAIT): number {
  if (gait === 'idle') return 1;
  const r = gait === 'walk' ? ref.walkRefMps : ref.runRefMps;
  return Math.max(0.5, Math.min(1.8, speed / r));
}

export class PedestrianAnimation {
  private mgr: AnimationManager;
  gait: Gait = 'idle';
  constructor(root: Object3D, clips: AnimationClip[], private ref: GaitReference = DEFAULT_GAIT) {
    this.mgr = new AnimationManager(root, clips);
    this.mgr.play('idle', 0);
  }
  update(dtS: number, speed: number): void {
    this.gait = chooseGait(speed, this.gait);
    this.mgr.play(this.gait, 0.25, { timeScale: gaitTimeScale(this.gait, speed, this.ref), syncPhase: this.gait !== 'idle' });
    this.mgr.setTimeScale(this.gait, gaitTimeScale(this.gait, speed, this.ref));
    this.mgr.update(dtS);
  }
  copyFrom(o: PedestrianAnimation): void { this.gait = o.gait; }
  dispose(): void { this.mgr.dispose(); }
}
