import { angleDiffDeg, bearingDeg, wrap360 } from './heading-converter';
import { haversineMetres } from './gps-to-world';

export interface SmootherOptions {
  headingTauMs: number;
  speedTauMs: number;
  yawRateTauMs: number;
  /** Below this speed the heading is frozen (GPS course is noise at a standstill). */
  minSpeedForHeading: number;
  /** Dead-band: while nearly stopped, ignore position changes smaller than accuracy*k. */
  jitterAccuracyK: number;
  /** A dt larger than this snaps instead of smoothing (tab was hidden, long gap). */
  snapDtMs: number;
}

export const DEFAULT_SMOOTH: SmootherOptions = {
  headingTauMs: 220, speedTauMs: 300, yawRateTauMs: 250, minSpeedForHeading: 0.8, jitterAccuracyK: 0.35, snapDtMs: 1500,
};

export interface RawMotion { lat: number; lng: number; headingDeg: number | null; speedMps: number | null; accuracyM: number | null }

export interface SmoothedMotion {
  lat: number;
  lng: number;
  headingDeg: number;
  speedMps: number;
  /** rad/s about +Y of the model (positive = turning LEFT). */
  yawRate: number;
  /** m/s^2 along the heading (negative = braking). */
  accel: number;
  /** metres travelled this step according to the smoothed speed (drives wheel roll / gait phase). */
  stepM: number;
}

const alpha = (dtMs: number, tauMs: number) => 1 - Math.exp(-dtMs / Math.max(1, tauMs));

export class MovementSmoother {
  private init = false;
  private lat = 0; private lng = 0;
  private heading = 0; private speed = 0; private yawRate = 0; private accel = 0;
  private prevHeading = 0; private prevSpeed = 0;
  readonly opts: SmootherOptions;

  constructor(opts: Partial<SmootherOptions> = {}) { this.opts = { ...DEFAULT_SMOOTH, ...opts }; }

  reset(): void { this.init = false; }

  update(dtMs: number, raw: RawMotion): SmoothedMotion {
    const o = this.opts;
    if (!this.init) {
      this.init = true;
      this.lat = raw.lat; this.lng = raw.lng;
      this.heading = raw.headingDeg ?? 0; this.speed = raw.speedMps ?? 0;
      this.prevHeading = this.heading; this.prevSpeed = this.speed;
      return { lat: this.lat, lng: this.lng, headingDeg: this.heading, speedMps: this.speed, yawRate: 0, accel: 0, stepM: 0 };
    }
    const dt = Math.max(0, dtMs);
    const snap = dt > o.snapDtMs;
    const dtEff = snap ? o.snapDtMs : dt;
    const here = { lat: this.lat, lng: this.lng };
    const moved = haversineMetres(here, raw);

    // speed: provided, else derived from displacement
    const rawSpeed = raw.speedMps != null ? Math.max(0, raw.speedMps) : (dt > 0 ? (moved / dt) * 1000 : this.speed);
    this.speed += (rawSpeed - this.speed) * (snap ? 1 : alpha(dtEff, o.speedTauMs));

    // position dead-band against GPS jitter while (almost) stopped
    const acc = raw.accuracyM ?? 0;
    if (!(rawSpeed < 0.3 && this.speed < 0.3 && moved < acc * o.jitterAccuracyK)) { this.lat = raw.lat; this.lng = raw.lng; }

    // heading: provided course, else bearing of the move; frozen when (almost) stopped
    let target: number | null = raw.headingDeg;
    if (target == null && moved > 0.4) target = bearingDeg(here, raw);
    if (target != null && (this.speed >= o.minSpeedForHeading || snap)) {
      const diff = angleDiffDeg(this.heading, target);
      this.heading = wrap360(this.heading + diff * (snap ? 1 : alpha(dtEff, o.headingTauMs)));
    }

    // derived rates (low-passed). yawRate is left-positive: heading increases clockwise (= right turn).
    if (dtEff > 0) {
      const instYaw = -((angleDiffDeg(this.prevHeading, this.heading) * Math.PI) / 180) / (dtEff / 1000);
      this.yawRate += (instYaw - this.yawRate) * alpha(dtEff, o.yawRateTauMs);
      const instAcc = (this.speed - this.prevSpeed) / (dtEff / 1000);
      this.accel += (instAcc - this.accel) * alpha(dtEff, o.yawRateTauMs);
    }
    this.prevHeading = this.heading; this.prevSpeed = this.speed;
    if (this.speed < o.minSpeedForHeading * 0.5) this.yawRate *= 0.9;

    return { lat: this.lat, lng: this.lng, headingDeg: this.heading, speedMps: this.speed, yawRate: this.yawRate, accel: this.accel, stepM: (this.speed * dtEff) / 1000 };
  }
}
