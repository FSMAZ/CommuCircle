import {
  BufferGeometry, Color, DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Shape, ShapeGeometry, Vector3,
} from 'three';
import type { VehicleType } from '../types';

export const MARKER_COLORS: Record<VehicleType, string> = {
  bike: '#22695A', car: '#009E46', rickshaw: '#FFC72C', pedestrian: '#F2F2F2',
};
export const CLUSTER_COLOR = '#FFC72C';

export interface MarkerInstance {
  x: number; z: number;
  /** model yaw (rad) so the arrow points where the vehicle drives */
  yaw: number;
  /** marker length in metres (already includes the px->m conversion) */
  sizeM: number;
  type: VehicleType | 'cluster';
  count?: number;
}

/** One draw call for every vehicle that is too small on screen for a model: a flat arrow on the ground (+Z forward). */
export class FarMarkers {
  readonly mesh: InstancedMesh;
  private geo: BufferGeometry;
  private mat: MeshBasicMaterial;
  private tmpM = new Matrix4(); private tmpQ = new Quaternion(); private tmpP = new Vector3(); private tmpS = new Vector3();
  private up = new Vector3(0, 1, 0);
  private colors: Record<string, Color> = {};

  constructor(readonly capacity = 2048) {
    // arrow in the XZ plane, tip at +Z, unit length
    const sh = new Shape();
    sh.moveTo(0, 0.5); sh.lineTo(0.34, -0.5); sh.lineTo(0, -0.28); sh.lineTo(-0.34, -0.5); sh.closePath();
    const g = new ShapeGeometry(sh);
    // ShapeGeometry lies in XY facing +Z; rotate so it lies on XZ facing +Y (map ground) with the tip along +Z
    g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); // after this: tip towards +Z (see tests)
    this.geo = g;
    this.mat = new MeshBasicMaterial({ side: DoubleSide, toneMapped: false });
    this.mesh = new InstancedMesh(this.geo, this.mat, capacity);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.renderOrder = 2;
    for (const [k, v] of Object.entries(MARKER_COLORS)) this.colors[k] = new Color(v);
    this.colors.cluster = new Color(CLUSTER_COLOR);
  }

  set(items: MarkerInstance[]): void {
    const n = Math.min(items.length, this.capacity);
    for (let i = 0; i < n; i++) {
      const it = items[i];
      const isCluster = it.type === 'cluster';
      const size = isCluster ? it.sizeM * (1 + Math.min(1.2, Math.log2(Math.max(1, it.count ?? 1)) * 0.25)) : it.sizeM;
      this.tmpP.set(it.x, 0.15, it.z);
      this.tmpQ.setFromAxisAngle(this.up, isCluster ? 0 : it.yaw);
      this.tmpS.set(isCluster ? size : size * 0.8, 1, size);
      this.tmpM.compose(this.tmpP, this.tmpQ, this.tmpS);
      this.mesh.setMatrixAt(i, this.tmpM);
      this.mesh.setColorAt(i, this.colors[it.type]);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  dispose(): void { this.geo.dispose(); this.mat.dispose(); this.mesh.dispose(); }
}

