import { AnimationAction, AnimationClip, AnimationMixer, LoopOnce, LoopRepeat, type Object3D } from 'three';

/** Thin wrapper over AnimationMixer: crossfaded looping clips with per-clip time scale. */
export class AnimationManager {
  readonly mixer: AnimationMixer;
  private actions = new Map<string, AnimationAction>();
  private current: string | null = null;

  constructor(root: Object3D, clips: AnimationClip[]) {
    this.mixer = new AnimationMixer(root);
    for (const c of clips) this.actions.set(c.name, this.mixer.clipAction(c));
  }

  has(name: string): boolean { return this.actions.has(name); }
  get playing(): string | null { return this.current; }

  play(name: string, fadeS = 0.25, opts: { loop?: boolean; timeScale?: number; syncPhase?: boolean } = {}): void {
    const next = this.actions.get(name);
    if (!next) return;
    if (this.current === name) { if (opts.timeScale != null) next.setEffectiveTimeScale(opts.timeScale); return; }
    const prev = this.current ? this.actions.get(this.current) : undefined;
    next.reset();
    next.setLoop(opts.loop === false ? LoopOnce : LoopRepeat, opts.loop === false ? 1 : Infinity);
    next.clampWhenFinished = opts.loop === false;
    next.setEffectiveTimeScale(opts.timeScale ?? 1).setEffectiveWeight(1);
    if (opts.syncPhase && prev) next.time = (prev.time / Math.max(1e-6, prev.getClip().duration)) * next.getClip().duration;
    next.play();
    if (prev) prev.crossFadeTo(next, fadeS, true); else next.fadeIn(fadeS);
    this.current = name;
  }

  setTimeScale(name: string, ts: number): void { this.actions.get(name)?.setEffectiveTimeScale(ts); }

  stopAll(fadeS = 0.2): void {
    for (const a of this.actions.values()) if (a.isRunning()) a.fadeOut(fadeS);
    this.current = null;
  }

  update(dtS: number): void { this.mixer.update(dtS); }

  dispose(): void { this.mixer.stopAllAction(); this.actions.clear(); }
}
