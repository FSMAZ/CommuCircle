/** Shared types for the CommuCircle 3D mobility feature. Product naming is kept as Driver/Rider (not Captain/Circler). */
export type VehicleType = 'bike' | 'car' | 'rickshaw' | 'pedestrian';
export type LodLevel = 0 | 1 | 2;
/** `marker` = no model, drawn by the instanced far-marker layer. */
export type LodChoice = LodLevel | 'marker';
export type EntityStatus = 'active' | 'idle' | 'stopped' | 'offline';

/** Wire contract (what a backend / socket / poller sends). See Docs/3D_MOBILITY_ASSET_SPECIFICATION.md §GPS contract. */
export interface LocationUpdateWire {
  entityId: string;
  vehicleType: VehicleType;
  /** e.g. "bike.commuter" | "car.sedan" | "car.default". Unknown keys fall back to `<vehicleType>.default`. */
  assetKey?: string;
  lat: number;
  lng: number;
  /** Degrees clockwise from true north, 0..360. Null/absent => derived from motion. */
  heading?: number | null;
  /** Metres per second (NOT km/h). */
  speed?: number | null;
  /** Horizontal accuracy radius in metres. */
  accuracy?: number | null;
  /** ISO-8601 string or epoch milliseconds, device/server timestamp of the fix. */
  recordedAt: string | number;
  status?: EntityStatus;
  /** Optional per-entity livery override (hex). Defaults come from the asset's own materials. */
  livery?: { body?: string; accent?: string };
}

export interface NormalizedLocation {
  entityId: string;
  vehicleType: VehicleType;
  assetKey: string;
  lat: number;
  lng: number;
  headingDeg: number | null;
  speedMps: number | null;
  accuracyM: number | null;
  recordedAtMs: number;
  receivedAtMs: number;
  status: EntityStatus;
  livery?: { body?: string; accent?: string };
}

export interface LngLat { lng: number; lat: number }
export interface Vec3 { x: number; y: number; z: number }

export interface Livery { body?: string; accent?: string }
