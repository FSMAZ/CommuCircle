import { angleDiffDeg, bearingDeg, lerpAngleDeg } from './heading-converter';
import { haversineMetres } from './gps-to-world';

export interface Fix {
  /** device/server time of the fix, epoch ms */
  t: number;
  /** local arrival time, epoch ms */
  receivedAt: number;
  lat: number;
  lng: number;
  headingDeg: number | null;
  speedMps: number | null;
  accuracyM: number | null;
}

export type InterpState = 'empty' | 'interpolating' | 'holding' | 'extrapolating';

export interface Sampled {
  lat: number;
  lng: number;
  headingDeg: number | null;
  speedMps: number | null;
  accuracyM: number | null;
  state: InterpState;
  /** local ms since the newest fix arrived */
  ageMs: number;
  /** newest fix is older than staleMs: the UI should show the entity as stale/offline-ish */
  stale: boolean;
}

export interface InterpolatorOptions {
  /** How far behind "now" we render so there are usually two fixes to blend. 1 Hz GPS => ~1.5 s. */
  renderDelayMs: number;
  maxBuffer: number;
  staleMs: number;
  /** Dead-reckoning past the newest fix. OFF by default: showing a car where it probably is can mislead riders. */
  extrapolate: boolean;
  maxExtrapolateMs: number;
}

export const DEFAULT_INTERP: InterpolatorOptions = {
  renderDelayMs: 1500, maxBuffer: 12, staleMs: 20000, extrapolate: false, maxExtrapolateMs: 3000,
};

/**
 * Render-delay interpolation on the fix timeline. Device clocks are not trusted: we estimate the (arrival - fix)
 * offset as the minimum seen recently (= lowest-latency sample) and place "now" on the fix timeline with it.
 */
export class PositionInterpolator {
  private buf: Fix[] = [];
  private offsets: number[] = [];
  readonly opts: InterpolatorOptions;

  constructor(opts: Partial<InterpolatorOptions> = {}) { this.opts = { ...DEFAULT_INTERP, ...opts }; }

  get length(): number { return this.buf.length; }
  get latest(): Fix | undefined { return this.buf[this.buf.length - 1]; }

  /** returns false if the fix was dropped (duplicate/out of order) */
  push(f: Fix): boolean {
    const last = this.latest;
    if (last && f.t <= last.t) return false;
    this.buf.push(f);
    if (this.buf.length > this.opts.maxBuffer) this.buf.shift();
    this.offsets.push(f.receivedAt - f.t);
    if (this.offsets.length > 24) this.offsets.shift();
    return true;
  }

  clear(): void { this.buf.length = 0; this.offsets.length = 0; }

  private offset(): number { return this.offsets.length ? Math.min(...this.offsets) : 0; }

  sample(nowMs: number): Sampled {
    const n = this.buf.length;
    if (n === 0) return { lat: 0, lng: 0, headingDeg: null, speedMps: null, accuracyM: null, state: 'empty', ageMs: Infinity, stale: true };
    const last = this.buf[n - 1];
    const ageMs = Math.max(0, nowMs - last.receivedAt);
    const stale = ageMs > this.opts.staleMs;
    const target = nowMs - this.offset() - this.opts.renderDelayMs;
    const first = this.buf[0];

    const hold = (f: Fix, state: InterpState): Sampled => ({
      lat: f.lat, lng: f.lng, headingDeg: f.headingDeg, speedMps: f.speedMps, accuracyM: f.accuracyM, state, ageMs, stale,
    });

    if (target <= first.t) return hold(first, 'holding');
    if (target >= last.t) {
      const over = target - last.t;
      if (this.opts.extrapolate && !stale && over <= this.opts.maxExtrapolateMs && last.speedMps != null && last.headingDeg != null && last.speedMps > 0.3) {
        const d = last.speedMps * (over / 1000);
        const h = (last.headingDeg * Math.PI) / 180;
        const dLat = (d * Math.cos(h)) / 111320;
        const dLng = (d * Math.sin(h)) / (111320 * Math.cos((last.lat * Math.PI) / 180));
        return { ...hold(last, 'extrapolating'), lat: last.lat + dLat, lng: last.lng + dLng };
      }
      return hold(last, 'holding');
    }
    // find segment [a,b] containing target
    let i = n - 2;
    while (i > 0 && this.buf[i].t > target) i--;
    const a = this.buf[i], b = this.buf[i + 1];
    const u = (target - a.t) / (b.t - a.t);
    const lat = a.lat + (b.lat - a.lat) * u;
    const lng = a.lng + (b.lng - a.lng) * u;
    let headingDeg: number | null;
    if (a.headingDeg != null && b.headingDeg != null) headingDeg = lerpAngleDeg(a.headingDeg, b.headingDeg, u);
    else if (haversineMetres(a, b) > 0.5) headingDeg = bearingDeg(a, b);
    else headingDeg = a.headingDeg ?? b.headingDeg;
    const speedMps = a.speedMps != null && b.speedMps != null ? a.speedMps + (b.speedMps - a.speedMps) * u : (a.speedMps ?? b.speedMps);
    const accuracyM = a.accuracyM != null && b.accuracyM != null ? a.accuracyM + (b.accuracyM - a.accuracyM) * u : (a.accuracyM ?? b.accuracyM);
    return { lat, lng, headingDeg, speedMps, accuracyM, state: 'interpolating', ageMs, stale };
  }
}

export { angleDiffDeg };
