/**
 * Heading conventions
 *   GPS heading : degrees, clockwise from true north (0=N, 90=E, 180=S, 270=W).
 *   World frame : X = east, Y = up, Z = south (this is what the MapLibre custom-layer matrix maps to mercator).
 *   Model frame : +Z forward, +X left, +Y up (glTF, see the asset spec).
 *   Model yaw   : rotation about +Y, counter-clockwise seen from above.
 *
 *   yaw = PI - heading      (heading 0 => yaw PI => model +Z points to -Z world = north)
 */
const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

/** Wrap an angle in radians to (-PI, PI]. */
export function wrapPi(a: number): number {
  let r = a % TAU;
  if (r > Math.PI) r -= TAU;
  else if (r <= -Math.PI) r += TAU;
  return r;
}

/** Wrap degrees to [0, 360). */
export function wrap360(d: number): number {
  const r = d % 360;
  return r < 0 ? r + 360 : r;
}

export function headingToYaw(headingDeg: number): number {
  return wrapPi(Math.PI - headingDeg * DEG);
}

export function yawToHeading(yaw: number): number {
  return wrap360((Math.PI - yaw) / DEG);
}

/** Unit vector of the model's forward (+Z) axis in the world frame for a given GPS heading. */
export function forwardFromHeading(headingDeg: number): { x: number; z: number } {
  const yaw = headingToYaw(headingDeg);
  return { x: Math.sin(yaw), z: Math.cos(yaw) };
}

/** Signed shortest difference b - a in degrees, in (-180, 180]. */
export function angleDiffDeg(a: number, b: number): number {
  let d = (b - a) % 360;
  if (d > 180) d -= 360;
  else if (d <= -180) d += 360;
  return d;
}

export function lerpAngleDeg(a: number, b: number, t: number): number {
  return wrap360(a + angleDiffDeg(a, b) * t);
}

/** Initial great-circle bearing from p to q in degrees clockwise from north (local flat approximation is fine for short hops). */
export function bearingDeg(p: { lat: number; lng: number }, q: { lat: number; lng: number }): number {
  const f1 = p.lat * DEG, f2 = q.lat * DEG, dl = (q.lng - p.lng) * DEG;
  const y = Math.sin(dl) * Math.cos(f2);
  const x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
  return wrap360(Math.atan2(y, x) / DEG);
}
