/**
 * Stand-alone viewer + calibration scene. Uses the SAME adapter code as the map layer (AssetCache, createRig,
 * controllers, headingToYaw) so what you see here is what MapLibre gets.
 *
 *   window.viewer.show({ key, lod, view, bg })      single asset, camera presets: neutral | top | front34 | side | rear34
 *   window.viewer.headings({ key, lod })            four copies at GPS headings 0/90/180/270 on a compass rose
 *   window.viewer.steering({ key, lod })            yaw-rate sweep: wheels/steering (+ lean for bikes)
 *   window.viewer.gait({ lod })                     pedestrian idle / walk / run phase strip
 */
import {
  AmbientLight, CanvasTexture, CircleGeometry, Color, DirectionalLight, GridHelper, Group, HemisphereLight, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera,
  PMREMGenerator, RingGeometry, Scene, Sprite, SpriteMaterial, Vector3, WebGLRenderer, ConeGeometry, CylinderGeometry, MeshStandardMaterial,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AssetCache } from '../assets/asset-cache';
import { AssetLoader } from '../assets/asset-loader';
import { fetchManifest, referenceSizeM, type MobilityManifest } from '../assets/asset-manifest';
import { createRig } from '../vehicles/vehicle-factory';
import type { Rig } from '../vehicles/model-rig';
import { headingToYaw } from '../tracking/heading-converter';
import type { LodLevel, VehicleType } from '../types';
import { BRAND } from './brand';

type View = 'neutral' | 'top' | 'front34' | 'side' | 'rear34';
type Bg = 'neutral' | 'darkmap';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: false });
renderer.setPixelRatio(1);
const scene = new Scene();
const camera = new PerspectiveCamera(30, 1, 0.05, 500);
const pmrem = new PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.7;
scene.add(new HemisphereLight(0xffffff, 0x8a8a80, 0.9));
const sun = new DirectionalLight(0xffffff, 1.7); sun.position.set(-6, 12, 7); scene.add(sun);
scene.add(new AmbientLight(0xffffff, 0.15));

let manifest: MobilityManifest; let cache: AssetCache;
const stage = new Group(); scene.add(stage);
let rigs: Rig[] = [];

function clearStage(): void {
  for (const r of rigs) r.dispose();
  rigs = [];
  while (stage.children.length) { const c = stage.children[0]; stage.remove(c); }
}

function size(w: number, h: number): void { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }

function ground(radius: number, bg: Bg): void {
  const dark = bg === 'darkmap';
  scene.background = new Color(dark ? '#16241f' : '#e9ecea');
  const disc = new Mesh(new CircleGeometry(radius, 96), new MeshBasicMaterial({ color: dark ? '#1c2f28' : '#f6f7f6' }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = -0.002; stage.add(disc);
  const grid = new GridHelper(radius * 2, Math.round(radius * 2), dark ? '#2c4a3f' : '#c9d0cc', dark ? '#223a31' : '#dde2df');
  grid.position.y = 0; stage.add(grid);
}

function blobShadow(w: number, l: number, parent: Object3D): void {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const m = new Mesh(new CircleGeometry(0.5, 32), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.scale.set(w * 1.25, l * 1.18, 1); m.position.y = 0.004; parent.add(m);
}

function label(text: string, color = '#ffffff', scale = 1): Sprite {
  const c = document.createElement('canvas'); c.width = 768; c.height = 128; const g = c.getContext('2d')!;
  g.font = 'bold 64px DejaVu Sans, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.strokeText(text, 384, 64); g.fillStyle = color; g.fillText(text, 384, 64);
  const s = new Sprite(new SpriteMaterial({ map: new CanvasTexture(c), transparent: true, depthTest: false })); s.scale.set(5.4 * scale, 0.9 * scale, 1); s.renderOrder = 10; return s;
}

async function place(key: string, lod: LodLevel, type?: VehicleType): Promise<Rig> {
  const resolved = cache.resolve(key, type ?? (key.split('.')[0] as VehicleType));
  const t = await cache.get(resolved, lod);
  const rig = createRig(t, t.model.type); rigs.push(rig); stage.add(rig.root); return rig;
}

function frameCamera(view: View, center: Vector3, L: number, H: number, aspectBoost = 1): void {
  const d = Math.max(L, H * 1.6) * 1.9 * aspectBoost;
  const c = center.clone(); c.y = H * 0.42;
  const dir: Record<View, [number, number, number]> = {
    neutral: [0.78, 0.46, 0.72], front34: [0.62, 0.36, 0.86], rear34: [0.62, 0.36, -0.86], side: [-1, 0.06, 0], top: [0, 1, 0.0001],
  };
  const v = new Vector3(...dir[view]).normalize().multiplyScalar(d);
  camera.position.copy(c).add(v); camera.up.set(0, 1, 0); if (view === 'top') camera.up.set(0, 0, -1);
  camera.lookAt(c); camera.updateProjectionMatrix();
}

const ready = (async () => {
  manifest = await fetchManifest('/assets/mobility/manifest.json');
  cache = new AssetCache(manifest, new AssetLoader());
})();

function render(): void { renderer.render(scene, camera); }

const api = {
  ready,
  size,
  render,
  async show(o: { key: string; lod?: LodLevel; view?: View; bg?: Bg; w?: number; h?: number; night?: boolean; livery?: { body?: string; accent?: string } }) {
    await ready; clearStage(); size(o.w ?? 960, o.h ?? 640);
    const lod = o.lod ?? 0; const bg = o.bg ?? 'neutral';
    const rig = await place(o.key, lod);
    const model = cache.model(rig.assetKey); const dim = model.dimensions;
    ground(Math.max(dim.length, 3) * 2.2, bg);
    blobShadow(dim.width, dim.length, stage); stage.remove(rig.root); stage.add(rig.root);
    if (o.livery) { const { LiveryCache } = await import('../rendering/livery'); rig.applyLivery(o.livery, new LiveryCache()); }
    rig.update({ dtMs: 16, timeMs: 0, night: !!o.night, indicator: 'off', animate: false, motion: { lat: 24.86, lng: 67, headingDeg: 0, speedMps: 0, yawRate: 0, accel: 0, stepM: 0 } });
    frameCamera(o.view ?? 'neutral', new Vector3(0, 0, 0), model.type === 'pedestrian' ? dim.height * 1.25 : dim.length, dim.height);
    render(); return { key: rig.assetKey, lod: rig.lod, tris: countTris(rig.root) };
  },

  /** four vehicles on a compass rose at GPS headings 0/90/180/270; top-down, north = up */
  async headings(o: { key: string; lod?: LodLevel; w?: number; h?: number; bg?: Bg }) {
    await ready; clearStage(); size(o.w ?? 900, o.h ?? 900);
    const R = 7.5; ground(R * 1.45, o.bg ?? 'darkmap');
    const ring = new Mesh(new RingGeometry(R - 0.04, R + 0.04, 128), new MeshBasicMaterial({ color: BRAND.yellow, side: 2 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; stage.add(ring);
    const names: Array<[number, string, [number, number]]> = [[0, 'N', [0, -1]], [90, 'E', [1, 0]], [180, 'S', [0, 1]], [270, 'W', [-1, 0]]];
    for (const [h, n, [dx, dz]] of names) {
      const rig = await place(o.key, o.lod ?? 0);
      rig.root.position.set(dx * R * 0.62, 0, dz * R * 0.62); rig.root.rotation.y = headingToYaw(h);
      const t = label(`${n} · heading ${h}°`, n === 'N' ? BRAND.yellow : '#ffffff', 1.0); t.position.set(dx * R * 1.18, 0.6, dz * R * 1.18); stage.add(t);
      // independent arrow = where the GPS heading says the vehicle travels (compass: N=-Z, E=+X), NOT derived from the model
      const ang = (h * Math.PI) / 180; const dirV = new Vector3(Math.sin(ang), 0, -Math.cos(ang));
      const a = new Mesh(new ConeGeometry(0.3, 1.1, 20), new MeshStandardMaterial({ color: BRAND.green }));
      a.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dirV); a.position.set(dx * R * 0.62, 2.3, dz * R * 0.62); stage.add(a);
    }
    const cx = label('NORTH = −Z (up)', BRAND.yellow, 1.1); cx.position.set(0, 0.5, -R * 1.42); stage.add(cx);
    camera.fov = 38; camera.position.set(0, R * 4.1, 0.0001); camera.up.set(0, 0, -1); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); render();
    return { checked: rigs.map((r) => (r.root.rotation.y * 180) / Math.PI) };
  },

  /** yaw-rate sweep: left turn = steer left (+X) and bikes lean into it */
  async steering(o: { key: string; lod?: LodLevel; w?: number; h?: number; bg?: Bg }) {
    await ready; clearStage(); size(o.w ?? 1200, o.h ?? 620);
    const rates = [-0.45, -0.22, 0, 0.22, 0.45]; const model0 = cache.model(cache.resolve(o.key, o.key.split('.')[0] as VehicleType));
    const gap = Math.max(model0.dimensions.width, 1.6) * 1.35; ground(gap * 3.6, o.bg ?? 'neutral');
    for (let i = 0; i < rates.length; i++) {
      const rig = await place(o.key, o.lod ?? 0); rig.root.position.set((i - 2) * gap, 0, 0); rig.root.rotation.y = headingToYaw(0);
      for (let k = 0; k < 120; k++) rig.update({ dtMs: 16, timeMs: k * 16, night: false, indicator: 'off', animate: false, motion: { lat: 24.86, lng: 67, headingDeg: 0, speedMps: 8, yawRate: rates[i], accel: 0, stepM: 0.13 } });
      const t = label(rates[i] === 0 ? 'straight' : rates[i] > 0 ? `LEFT ${rates[i]}` : `RIGHT ${-rates[i]}`, rates[i] > 0 ? BRAND.yellow : rates[i] < 0 ? '#9fe3c2' : '#ffffff', 0.55); t.position.set((i - 2) * gap, model0.dimensions.height + 0.55, 0); stage.add(t);
    }
    const L = model0.dimensions.length;
    camera.fov = 32; camera.position.set(0, L * 1.9 + 3, -L * 2.2 - gap * 1.2); camera.up.set(0, 1, 0); camera.lookAt(0, 0.5, 0); camera.updateProjectionMatrix(); render();
    // tiny top-down inset is covered by the 'top' preset; here the camera is BEHIND the vehicles (they drive away from us, +Z away)
    return { rates };
  },

  async gait(o: { lod?: LodLevel; w?: number; h?: number }) {
    await ready; clearStage(); size(o.w ?? 1300, o.h ?? 560); ground(5, 'neutral');
    const speeds = [0, 1.6, 1.6, 1.6, 4.0, 4.0]; const steps = [0, 10, 22, 34, 12, 20];
    for (let i = 0; i < 6; i++) {
      const rig = await place('pedestrian.standard', o.lod ?? 0);
      rig.root.position.set((i - 2.5) * 1.35, 0, 0); rig.root.rotation.y = Math.PI / 2; // faces +X (screen right from the camera below)
      for (let k = 0; k < steps[i] + 60; k++) rig.update({ dtMs: 33, timeMs: k * 33, night: false, indicator: 'off', animate: true, motion: { lat: 24.86, lng: 67, headingDeg: 90, speedMps: speeds[i], yawRate: 0, accel: 0, stepM: 0 } });
      const t = label(i === 0 ? 'idle' : speeds[i] > 3 ? `run ${speeds[i]} m/s` : `walk ${speeds[i]} m/s`, i === 0 ? '#ffffff' : speeds[i] > 3 ? BRAND.yellow : '#9fe3c2', 0.36); t.position.set((i - 2.5) * 1.35, 2.05, 0); stage.add(t);
    }
    camera.fov = 26; camera.position.set(0, 1.1, 11.5); camera.up.set(0, 1, 0); camera.lookAt(0, 0.9, 0); camera.updateProjectionMatrix(); render();
  },
  ref: referenceSizeM,
};

function countTris(root: Object3D): number {
  let n = 0; root.traverse((o) => { const m = o as unknown as { isMesh?: boolean; geometry?: { index?: { count: number }; attributes: { position: { count: number } } }; visible: boolean }; if (m.isMesh && m.geometry) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return Math.round(n);
}

(window as unknown as { viewer: typeof api }).viewer = api;
