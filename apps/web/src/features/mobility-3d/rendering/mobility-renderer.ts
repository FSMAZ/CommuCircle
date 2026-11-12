import {
  DirectionalLight, HemisphereLight, Matrix4, PerspectiveCamera, PMREMGenerator, Scene, WebGLRenderer, type Texture,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Livery, LngLat, LodChoice, LodLevel, NormalizedLocation, VehicleType, Vec3 } from '../types';
import { AssetCache } from '../assets/asset-cache';
import { AssetLoader } from '../assets/asset-loader';
import { referenceSizeM, type LodPolicy, type MobilityManifest } from '../assets/asset-manifest';
import { DEFAULT_LOD_POLICY, DEFAULT_SIZING, decideSize, pickLod, selectModelBudget, type SizingOptions } from '../lod/lod-manager';
import { headingToYaw } from '../tracking/heading-converter';
import { WorldFrame, metresPerPixel } from '../tracking/gps-to-world';
import { PositionInterpolator, type InterpolatorOptions } from '../tracking/position-interpolator';
import { MovementSmoother, type SmootherOptions, type SmoothedMotion } from '../tracking/movement-smoother';
import { VisibilityFilter, type Bounds, type VisibilityOptions } from '../visibility/visibility-filter';
import type { LocationStream } from '../stream/location-stream';
import type { Rig } from '../vehicles/model-rig';
import { FarMarkers, type MarkerInstance } from './far-markers';
import { clusterScreenPoints } from './clustering';
import { LiveryCache } from './livery';
import { ModelPool } from './model-pool';

export interface MobilityRendererOptions {
  manifest: MobilityManifest;
  baseUrl?: string;
  loader?: AssetLoader;
  /** hard cap on simultaneously drawn full models; the rest become markers (largest on screen win) */
  maxModels?: number;
  sizing?: Partial<SizingOptions>;
  lodPolicy?: Partial<LodPolicy>;
  interpolator?: Partial<InterpolatorOptions>;
  smoother?: Partial<SmootherOptions>;
  visibility?: Partial<VisibilityOptions>;
  night?: boolean;
  /** derive turn-signal blinking from yaw rate. OFF by default: it is a visual hint, not vehicle telemetry. */
  autoIndicators?: boolean;
  clock?: () => number;
  clusterCellPx?: number;
  /** start clustering when more than this many entities are drawn as markers */
  clusterAbove?: number;
  maxRigCreatesPerFrame?: number;
  maxLoadsInFlight?: number;
  /** image-based lighting from RoomEnvironment (needed for chrome/paint to look right). Disable in tests. */
  environment?: boolean;
  onError?: (e: unknown) => void;
}

export interface RenderFrame {
  /** world(mercator)->clip matrix of the map camera (MapLibre `modelViewProjectionMatrix`) */
  mvp: ArrayLike<number>;
  zoom: number;
  center: LngLat;
  bounds?: Bounds;
  width: number;
  height: number;
}

interface Entity {
  id: string;
  type: VehicleType;
  assetKey: string;
  livery?: Livery;
  interp: PositionInterpolator;
  smoother: MovementSmoother;
  status: string;
  lod: LodChoice | null;
  rig: Rig | null;
  lastUpdate: number;
  world: Vec3;
  yaw: number;
  displayPx: number;
  scale: number;
  motion: SmoothedMotion | null;
  stale: boolean;
  indicatorUntil: number;
  indicator: 'off' | 'left' | 'right' | 'hazard';
  wantedLod: LodChoice;
}

export interface RendererStats {
  entities: number; models: number; markers: number; clusters: number; culled: number;
  poolCreated: number; poolReused: number; loadsInFlight: number; templates: number; frameMs: number;
}


/**
 * Owns the three.js scene. `update(frame)` is pure CPU (testable without WebGL); `draw(gl, frame)` renders.
 * World frame: metres from `world.origin`, X=east, Y=up, Z=south — identical to the custom-layer matrix.
 */
export class MobilityRenderer {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera();
  readonly world: WorldFrame;
  readonly cache: AssetCache;
  readonly pool: ModelPool;
  readonly liveries = new LiveryCache();
  readonly visibility: VisibilityFilter;
  readonly entities = new Map<string, Entity>();
  readonly markers = new FarMarkers();
  readonly stats: RendererStats = { entities: 0, models: 0, markers: 0, clusters: 0, culled: 0, poolCreated: 0, poolReused: 0, loadsInFlight: 0, templates: 0, frameMs: 0 };

  private opts: Required<Pick<MobilityRendererOptions, 'maxModels' | 'clusterCellPx' | 'clusterAbove' | 'maxRigCreatesPerFrame' | 'maxLoadsInFlight' | 'environment' | 'autoIndicators'>>;
  private sizing: SizingOptions;
  private policy: LodPolicy;
  private clock: () => number;
  private night: boolean;
  private lastNow = 0;
  private gl: WebGL2RenderingContext | null = null;
  private renderer: WebGLRenderer | null = null;
  private envTexture: Texture | null = null;
  private loadsInFlight = 0;
  private unsub: Array<() => void> = [];
  private mvpWorld = new Matrix4();
  private tmpM = new Matrix4();   // scratch for buildFrameMatrix ONLY
  private drawM = new Matrix4();  // projection used by draw()
  glLost = false;
  needsRepaint = true;
  onRepaint?: () => void;

  constructor(private o: MobilityRendererOptions) {
    this.world = new WorldFrame({ lng: 67.0, lat: 24.86 });
    this.cache = new AssetCache(o.manifest, o.loader ?? new AssetLoader({ baseUrl: o.baseUrl }));
    this.pool = new ModelPool(this.cache);
    this.visibility = new VisibilityFilter({ viewportMargin: 0.25, radiusM: null, ...o.visibility });
    this.opts = {
      maxModels: o.maxModels ?? 60, clusterCellPx: o.clusterCellPx ?? 28, clusterAbove: o.clusterAbove ?? 40,
      maxRigCreatesPerFrame: o.maxRigCreatesPerFrame ?? 4, maxLoadsInFlight: o.maxLoadsInFlight ?? 4,
      environment: o.environment ?? true, autoIndicators: o.autoIndicators ?? false,
    };
    this.sizing = { ...DEFAULT_SIZING, ...o.sizing };
    this.policy = { ...(o.manifest.lodPolicy ?? DEFAULT_LOD_POLICY), ...o.lodPolicy };
    this.clock = o.clock ?? (() => Date.now());
    this.night = o.night ?? false;
    this.camera.matrixAutoUpdate = false;
    this.scene.add(new HemisphereLight(0xffffff, 0x8a8a80, 1.1));
    const sun = new DirectionalLight(0xffffff, 1.6); sun.position.set(-40, 90, 30); this.scene.add(sun);
    this.scene.add(this.markers.mesh);
  }

  // ------------------------------------------------------------------ data in
  attachStream(stream: LocationStream): void {
    this.unsub.push(stream.onUpdate((u) => this.ingest(u)));
    this.unsub.push(stream.onRemove((id) => this.remove(id)));
  }

  setNight(on: boolean): void { this.night = on; this.needsRepaint = true; }

  ingest(u: NormalizedLocation): void {
    let e = this.entities.get(u.entityId);
    const key = this.cache.resolve(u.assetKey, u.vehicleType);
    if (!e) {
      e = {
        id: u.entityId, type: u.vehicleType, assetKey: key, livery: u.livery,
        interp: new PositionInterpolator(this.o.interpolator), smoother: new MovementSmoother(this.o.smoother),
        status: u.status, lod: null, rig: null, lastUpdate: 0, world: { x: 0, y: 0, z: 0 }, yaw: 0, displayPx: 0, scale: 1,
        motion: null, stale: false, indicatorUntil: 0, indicator: 'off', wantedLod: 'marker',
      };
      this.entities.set(u.entityId, e);
      // LOD2 is small (<200 KB): warm it right away so there is something better than a dot soon
      this.cache.get(key, 2).catch(() => {});
    } else if (e.assetKey !== key || e.type !== u.vehicleType) {
      e.assetKey = key; e.type = u.vehicleType; this.dropRig(e);
    }
    e.livery = u.livery ?? e.livery;
    e.status = u.status;
    e.interp.push({ t: u.recordedAtMs, receivedAt: u.receivedAtMs, lat: u.lat, lng: u.lng, headingDeg: u.headingDeg, speedMps: u.speedMps, accuracyM: u.accuracyM });
    this.needsRepaint = true;
  }

  remove(id: string): void {
    const e = this.entities.get(id);
    if (!e) return;
    this.dropRig(e);
    this.entities.delete(id);
    this.needsRepaint = true;
  }

  private dropRig(e: Entity): void { if (e.rig) { this.pool.release(e.rig); e.rig = null; e.lod = null; } }

  // ------------------------------------------------------------------ per-frame CPU work
  /** whether something is still moving/loading and the host should keep requesting frames */
  get animating(): boolean {
    if (this.needsRepaint || this.loadsInFlight > 0) return true;
    for (const e of this.entities.values()) if (e.rig || e.interp.length) return true;
    return false;
  }

  private projectedNdc(x: number, z: number, out: { x: number; y: number; w: number }): void {
    const m = this.mvpWorld.elements;
    out.w = m[3] * x + m[11] * z + m[15];
    out.x = (m[0] * x + m[8] * z + m[12]) / out.w;
    out.y = (m[1] * x + m[9] * z + m[13]) / out.w;
  }

  update(frame: RenderFrame): void {
    const t0 = performance.now();
    const now = this.clock();
    const dtGlobal = this.lastNow ? Math.min(2000, now - this.lastNow) : 16;
    this.lastNow = now;

    if (frame.bounds) this.visibility.setViewport(frame.bounds, frame.center);
    if (this.world.distanceFromOrigin(frame.center) > 2500 || this.world.version === 1 && this.entities.size && this.world.distanceFromOrigin(frame.center) > 50_000) {
      this.world.rebase(frame.center);
    }
    this.buildFrameMatrix(frame);

    const ndc = { x: 0, y: 0, w: 0 };
    const cands: Array<{ id: string; displayPx: number; e: Entity }> = [];
    let culled = 0;
    for (const e of this.entities.values()) {
      const s = e.interp.sample(now);
      if (s.state === 'empty') continue;
      e.stale = s.stale;
      if (e.status === 'offline' || !this.visibility.isVisible(s)) { this.hideEntity(e); culled++; continue; }
      const dt = e.lastUpdate ? now - e.lastUpdate : dtGlobal;
      e.lastUpdate = now;
      const motion = e.smoother.update(dt, s);
      e.motion = motion;
      this.world.toWorld(motion.lat, motion.lng, 0, e.world);
      this.projectedNdc(e.world.x, e.world.z, ndc);
      if (ndc.w <= 0 || Math.abs(ndc.x) > 1.25 || Math.abs(ndc.y) > 1.25) { this.hideEntity(e, true); culled++; e.lastUpdate = 0; continue; }
      const ref = referenceSizeM(this.cache.model(e.assetKey));
      const size = decideSize(ref, motion.lat, frame.zoom, this.sizing);
      e.displayPx = size.displayPx; e.scale = size.scale;
      e.yaw = headingToYaw(motion.headingDeg);
      this.updateIndicator(e, motion.yawRate, now);
      cands.push({ id: e.id, displayPx: size.displayPx, e });
    }

    const { models, markers } = selectModelBudget(cands, this.opts.maxModels);
    const markerList: Array<{ e: Entity }> = markers.map((c) => ({ e: c.e }));
    let creates = 0;
    for (const c of models) {
      const e = c.e;
      const want = pickLod(e.displayPx, e.lod, this.policy);
      e.wantedLod = want;
      if (want === 'marker') { this.dropRig(e); e.lod = 'marker'; markerList.push({ e }); continue; }
      let rig = e.rig;
      if (!rig || rig.lod !== want) {
        const fresh = creates < this.opts.maxRigCreatesPerFrame ? this.pool.tryAcquire(e.assetKey, want, e.type) : null;
        if (fresh) {
          creates++;
          fresh.applyLivery(e.livery, this.liveries);
          if (rig) { fresh.copyStateFrom(rig); this.pool.release(rig); }
          this.scene.add(fresh.root);
          e.rig = rig = fresh; e.lod = want;
        } else if (!this.cache.peek(e.assetKey, want)) {
          this.requestLoad(e.assetKey, want);
          // nothing better yet: try a cheaper LOD that IS loaded so the entity doesn't flash back to a dot
          if (!rig) {
            for (const l of [2, 1, 0] as LodLevel[]) {
              if (l !== want && this.cache.peek(e.assetKey, l) && creates < this.opts.maxRigCreatesPerFrame) {
                const f2 = this.pool.tryAcquire(e.assetKey, l, e.type);
                if (f2) { creates++; f2.applyLivery(e.livery, this.liveries); this.scene.add(f2.root); e.rig = rig = f2; e.lod = l; break; }
              }
            }
          }
        }
      }
      if (!rig) { markerList.push({ e }); continue; }
      rig.root.visible = true;
      rig.root.position.set(e.world.x, 0, e.world.z);
      rig.root.rotation.set(0, e.yaw, 0);
      rig.root.scale.setScalar(e.scale);
      rig.update({ dtMs: dtGlobal, timeMs: now, night: this.night, motion: e.motion!, indicator: e.indicator, animate: rig.lod <= 1 });
    }

    this.updateMarkers(markerList, frame);
    this.stats.entities = this.entities.size;
    this.stats.models = models.filter((c) => c.e.rig).length;
    this.stats.culled = culled;
    this.stats.poolCreated = this.pool.created; this.stats.poolReused = this.pool.reused;
    this.stats.loadsInFlight = this.loadsInFlight; this.stats.templates = this.cache.size;
    this.stats.frameMs = performance.now() - t0;
    this.needsRepaint = false;
  }

  private hideEntity(e: Entity, keepRig = false): void {
    if (e.rig && !keepRig) this.dropRig(e);
    else if (e.rig) e.rig.root.visible = false;
  }

  private updateIndicator(e: Entity, yawRate: number, now: number): void {
    if (!this.opts.autoIndicators) { e.indicator = 'off'; return; }
    if (Math.abs(yawRate) > 0.35) { e.indicator = yawRate > 0 ? 'left' : 'right'; e.indicatorUntil = now + 1500; }
    else if (now > e.indicatorUntil) e.indicator = 'off';
  }

  private requestLoad(key: string, lod: LodLevel): void {
    if (this.loadsInFlight >= this.opts.maxLoadsInFlight || this.cache.recentlyFailed(key, lod)) return;
    this.loadsInFlight++;
    this.cache.get(key, lod).then(() => { this.needsRepaint = true; this.onRepaint?.(); })
      .catch((err) => this.o.onError?.(err))
      .finally(() => { this.loadsInFlight--; });
  }

  private updateMarkers(list: Array<{ e: Entity }>, frame: RenderFrame): void {
    const items: MarkerInstance[] = [];
    const markerPx = 14;
    let clusters = 0;
    if (list.length > this.opts.clusterAbove) {
      const pts = list.map(({ e }) => {
        const m = this.mvpWorld.elements; const x = e.world.x, z = e.world.z;
        const w = m[3] * x + m[11] * z + m[15];
        return { id: e.id, x: ((m[0] * x + m[8] * z + m[12]) / w * 0.5 + 0.5) * frame.width, y: ((m[1] * x + m[9] * z + m[13]) / w * -0.5 + 0.5) * frame.height };
      });
      const byId = new Map(list.map(({ e }) => [e.id, e]));
      for (const c of clusterScreenPoints(pts, this.opts.clusterCellPx)) {
        const members = c.ids.map((id) => byId.get(id)!);
        const cx = members.reduce((s, m) => s + m.world.x, 0) / members.length;
        const cz = members.reduce((s, m) => s + m.world.z, 0) / members.length;
        const lat = members[0].motion?.lat ?? frame.center.lat;
        const mpp = metresPerPixel(lat, frame.zoom);
        if (members.length === 1) items.push({ x: cx, z: cz, yaw: members[0].yaw, sizeM: markerPx * mpp, type: members[0].type });
        else { clusters++; items.push({ x: cx, z: cz, yaw: 0, sizeM: markerPx * mpp * 1.2, type: 'cluster', count: members.length }); }
      }
    } else {
      for (const { e } of list) {
        const mpp = metresPerPixel(e.motion?.lat ?? frame.center.lat, frame.zoom);
        items.push({ x: e.world.x, z: e.world.z, yaw: e.yaw, sizeM: markerPx * mpp, type: e.type });
      }
    }
    this.markers.set(items);
    this.stats.markers = list.length; this.stats.clusters = clusters;
  }

  /** world(metres, RTC) -> clip: MVP(mercator) * T(origin) * S(s,-s,s) * RotX(pi/2) */
  buildFrameMatrix(frame: RenderFrame, into: Matrix4 = this.mvpWorld): Matrix4 {
    const s = this.world.scale;
    into.fromArray(Array.from(frame.mvp));
    this.tmpM.makeTranslation(this.world.originX, this.world.originY, 0);
    into.multiply(this.tmpM);
    this.tmpM.makeScale(s, -s, s); into.multiply(this.tmpM);
    this.tmpM.makeRotationX(Math.PI / 2); into.multiply(this.tmpM);
    return into;
  }

  // ------------------------------------------------------------------ GL
  initGL(gl: WebGL2RenderingContext): void {
    this.gl = gl;
    this.releaseGL();
    const r = new WebGLRenderer({ canvas: gl.canvas as HTMLCanvasElement, context: gl, antialias: false });
    r.autoClear = false;
    r.autoClearColor = false; r.autoClearDepth = false; r.autoClearStencil = false;
    this.renderer = r;
    if (this.opts.environment) {
      const pm = new PMREMGenerator(r);
      this.envTexture = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = this.envTexture;
      this.scene.environmentIntensity = 0.55;
      pm.dispose();
      r.resetState();
    }
    this.glLost = false;
    this.needsRepaint = true;
  }

  handleContextLost(): void {
    this.glLost = true;
    // GL objects are gone; drop our handles WITHOUT touching GL. Parsed templates/clones are plain JS and stay valid.
    this.renderer = null; this.envTexture = null; this.scene.environment = null;
  }

  handleContextRestored(gl: WebGL2RenderingContext): void { this.initGL(gl); }

  draw(frame: RenderFrame): void {
    if (!this.renderer || this.glLost || (this.gl && this.gl.isContextLost())) return;
    this.buildFrameMatrix(frame, this.drawM);
    // drawM maps world metres straight to clip space; the three camera is the identity (view = world)
    this.camera.projectionMatrix.copy(this.drawM);
    this.camera.projectionMatrixInverse.copy(this.drawM).invert();
    this.camera.matrixWorld.identity(); this.camera.matrixWorldInverse.identity();
    this.renderer.resetState();
    // MapLibre owns the drawing buffer size (devicePixelRatio, resizes); mirror it every frame
    const gl = this.gl;
    if (gl) this.renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    this.renderer.render(this.scene, this.camera);
    this.renderer.resetState();
  }

  render(frame: RenderFrame): void {
    this.update(frame);
    this.draw(frame);
  }

  /** Free GPU resources only (WebGLRenderer, env map). Entities, templates and pooled rigs stay valid for a later initGL(). */
  releaseGL(): void {
    if (this.renderer) { this.renderer.dispose(); this.renderer = null; }
    this.envTexture?.dispose(); this.envTexture = null;
  }

  dispose(): void {
    for (const u of this.unsub) u();
    this.unsub = [];
    for (const e of this.entities.values()) this.dropRig(e);
    this.entities.clear();
    this.pool.dispose(); this.liveries.dispose(); this.cache.dispose(); this.markers.dispose();
    this.releaseGL();
  }
}

