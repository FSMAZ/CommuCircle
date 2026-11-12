import type { EntityStatus, LocationUpdateWire, NormalizedLocation, VehicleType } from '../types';
import { wrap360 } from '../tracking/heading-converter';

/**
 * Transport-independent location stream.
 * Any transport (WebSocket, SSE, polling, a Supabase/Firebase channel ...) only has to call `stream.push(raw)`
 * or implement `LocationSource`. Everything downstream consumes `NormalizedLocation`.
 */
export interface LocationSource {
  /** start delivering raw payloads; returns an unsubscribe function */
  subscribe(onRaw: (raw: unknown) => void): () => void;
}

const VEHICLE_TYPES: ReadonlySet<string> = new Set(['bike', 'car', 'rickshaw', 'pedestrian']);
const STATUSES: ReadonlySet<string> = new Set(['active', 'idle', 'stopped', 'offline']);

export function parseTime(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v < 1e11 ? v * 1000 : v; // seconds -> ms
  if (typeof v === 'string') { const t = Date.parse(v); return Number.isFinite(t) ? t : null; }
  return null;
}

/** Validate + normalise one wire payload. Returns null for anything unusable (never throws). */
export function normalizeLocation(raw: unknown, receivedAtMs: number): NormalizedLocation | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<LocationUpdateWire> & Record<string, unknown>;
  if (typeof r.entityId !== 'string' || !r.entityId) return null;
  if (typeof r.vehicleType !== 'string' || !VEHICLE_TYPES.has(r.vehicleType)) return null;
  const lat = Number(r.lat), lng = Number(r.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  if (lat === 0 && lng === 0) return null; // null-island is a classic bad fix
  const recordedAtMs = parseTime(r.recordedAt);
  if (recordedAtMs == null) return null;
  const heading = r.heading == null ? null : Number(r.heading);
  const speed = r.speed == null ? null : Number(r.speed);
  const acc = r.accuracy == null ? null : Number(r.accuracy);
  const vt = r.vehicleType as VehicleType;
  const status: EntityStatus = typeof r.status === 'string' && STATUSES.has(r.status) ? (r.status as EntityStatus) : 'active';
  return {
    entityId: r.entityId,
    vehicleType: vt,
    assetKey: typeof r.assetKey === 'string' && r.assetKey ? r.assetKey : `${vt}.default`,
    lat, lng,
    headingDeg: heading != null && Number.isFinite(heading) ? wrap360(heading) : null,
    speedMps: speed != null && Number.isFinite(speed) ? Math.max(0, speed) : null,
    accuracyM: acc != null && Number.isFinite(acc) && acc >= 0 ? acc : null,
    recordedAtMs,
    receivedAtMs,
    status,
    livery: r.livery && typeof r.livery === 'object' ? r.livery : undefined,
  };
}

export interface StreamOptions {
  now?: () => number;
  /** Fixes older than this relative to arrival are dropped (replayed/buffered garbage). */
  maxAgeMs?: number;
  /** Fixes this far in the future are dropped (broken device clock). */
  maxFutureMs?: number;
}

export type UpdateHandler = (u: NormalizedLocation) => void;
export type RemoveHandler = (entityId: string, reason: 'revoked' | 'removed') => void;

export class LocationStream {
  private handlers = new Set<UpdateHandler>();
  private removeHandlers = new Set<RemoveHandler>();
  private lastT = new Map<string, number>();
  private authorized: Set<string> | null = null;
  private unsubs: Array<() => void> = [];
  private readonly now: () => number;
  private readonly maxAgeMs: number;
  private readonly maxFutureMs: number;
  stats = { received: 0, accepted: 0, rejected: 0, unauthorized: 0, outOfOrder: 0 };

  constructor(opts: StreamOptions = {}) {
    this.now = opts.now ?? (() => Date.now());
    this.maxAgeMs = opts.maxAgeMs ?? 10 * 60_000;
    this.maxFutureMs = opts.maxFutureMs ?? 60_000;
  }

  onUpdate(h: UpdateHandler): () => void { this.handlers.add(h); return () => this.handlers.delete(h); }
  onRemove(h: RemoveHandler): () => void { this.removeHandlers.add(h); return () => this.removeHandlers.delete(h); }

  attach(source: LocationSource): () => void {
    const un = source.subscribe((raw) => this.push(raw));
    this.unsubs.push(un);
    return () => { un(); this.unsubs = this.unsubs.filter((u) => u !== un); };
  }

  /**
   * Server authorisation is the source of truth. `null` = the server did not restrict (everything it sent is allowed).
   * A Set = ONLY these entities may be shown; anything not in it is dropped and any entity that disappears from the
   * set is removed from the scene. The client may narrow what it draws (viewport/radius) but never widen this.
   */
  setAuthorizedEntities(ids: Iterable<string> | null): void {
    const next = ids == null ? null : new Set(ids);
    if (this.authorized && next) for (const id of this.authorized) if (!next.has(id)) this.revoke(id);
    if (this.authorized && !next) { /* widening back to "unrestricted" is the server's call */ }
    this.authorized = next;
  }

  private revoke(id: string): void {
    this.lastT.delete(id);
    for (const h of this.removeHandlers) h(id, 'revoked');
  }

  removeEntity(id: string): void {
    this.lastT.delete(id);
    for (const h of this.removeHandlers) h(id, 'removed');
  }

  push(raw: unknown): void {
    if (Array.isArray(raw)) { for (const r of raw) this.push(r); return; }
    this.stats.received++;
    const t = this.now();
    const n = normalizeLocation(raw, t);
    if (!n) { this.stats.rejected++; return; }
    if (this.authorized && !this.authorized.has(n.entityId)) { this.stats.unauthorized++; return; }
    if (n.recordedAtMs < t - this.maxAgeMs && n.status !== 'offline') { this.stats.rejected++; return; }
    if (n.recordedAtMs > t + this.maxFutureMs) { this.stats.rejected++; return; }
    const prev = this.lastT.get(n.entityId);
    if (prev != null && n.recordedAtMs <= prev) { this.stats.outOfOrder++; return; }
    this.lastT.set(n.entityId, n.recordedAtMs);
    this.stats.accepted++;
    for (const h of this.handlers) h(n);
  }

  dispose(): void { for (const u of this.unsubs) u(); this.unsubs = []; this.handlers.clear(); this.removeHandlers.clear(); }
}
