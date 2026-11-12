import type { CustomLayerInterface, Map as MapLibreMap } from 'maplibre-gl';
import { MobilityRenderer, type RenderFrame } from './mobility-renderer';

type MvpArg = ArrayLike<number> | { modelViewProjectionMatrix?: ArrayLike<number>; defaultProjectionData?: { mainMatrix: ArrayLike<number> } };

/**
 * Pull the mercator(0..1) -> clip matrix out of the render argument across MapLibre generations.
 *   <= v4 : render(gl, matrix)                         -> the argument IS the matrix
 *   >= v5 : render(gl, { defaultProjectionData, ... }) -> `defaultProjectionData.mainMatrix` is the documented matrix for
 *           simple mercator custom layers. NOTE: `modelViewProjectionMatrix` is NOT in mercator 0..1 space in v6
 *           (verified in headless Chrome: it projects the map centre to w~5e7), so it is only a last resort.
 */
export function extractMvp(arg: MvpArg): ArrayLike<number> {
  if (typeof (arg as ArrayLike<number>).length === 'number') return arg as ArrayLike<number>;
  const o = arg as { modelViewProjectionMatrix?: ArrayLike<number>; defaultProjectionData?: { mainMatrix: ArrayLike<number> } };
  const m = o.defaultProjectionData?.mainMatrix ?? o.modelViewProjectionMatrix;
  if (!m) throw new Error('MobilityLayer: unsupported MapLibre render() argument');
  return m;
}

/**
 * MapLibre custom layer that shares the map's WebGL2 context with three.js (no second canvas, no z-order hacks).
 * Mercator projection only; in globe mode the layer stays idle and warns once.
 */
export class MobilityLayer implements CustomLayerInterface {
  readonly id: string;
  readonly type = 'custom' as const;
  readonly renderingMode = '3d' as const;
  private map: MapLibreMap | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private warnedGlobe = false;
  private frame: RenderFrame = { mvp: new Float64Array(16), zoom: 0, center: { lng: 0, lat: 0 }, width: 1, height: 1 };

  constructor(readonly renderer: MobilityRenderer, id = 'commucircle-mobility-3d') {
    this.id = id;
    renderer.onRepaint = () => this.map?.triggerRepaint();
  }

  /**
   * Recommended entry point. Adds the layer AND keeps it alive across WebGL context loss: MapLibre removes custom layers
   * when the context is lost and does not re-add them ("You will need to re-add it manually"), so we re-add on restore.
   * Returns an uninstall function (does not dispose the renderer; the owner of the renderer does that).
   */
  static install(map: MapLibreMap, renderer: MobilityRenderer, opts: { id?: string; beforeId?: string } = {}): { layer: MobilityLayer; uninstall: () => void } {
    const layer = new MobilityLayer(renderer, opts.id);
    map.addLayer(layer, opts.beforeId);
    // After a restore MapLibre reloads the style asynchronously; addLayer throws "Style is not done loading" until then.
    const readd = (): void => {
      try { if (!map.getLayer(layer.id)) map.addLayer(layer, opts.beforeId); }
      catch { map.once('idle', readd); map.once('styledata', readd); }
    };
    map.on('webglcontextrestored', readd);
    return { layer, uninstall: () => { map.off('webglcontextrestored', readd); map.off('idle', readd); map.off('styledata', readd); try { if (map.getLayer(layer.id)) map.removeLayer(layer.id); } catch { /* style already gone */ } } };
  }

  private onLost = (): void => { this.renderer.handleContextLost(); };

  onAdd(map: MapLibreMap, gl: WebGL2RenderingContext): void {
    this.map = map; this.gl = gl;
    this.renderer.initGL(gl);              // idempotent: (re)creates the three.js renderer on this context
    map.on('webglcontextlost', this.onLost);
    map.triggerRepaint();
  }

  onRemove(map: MapLibreMap): void {
    map.off('webglcontextlost', this.onLost);
    // MapLibre calls this both for a real removeLayer() and when the context was lost. Never dispose the scene here.
    if (this.gl?.isContextLost()) this.renderer.handleContextLost(); else this.renderer.releaseGL();
    this.map = null; this.gl = null;
  }

  render(gl: WebGL2RenderingContext, arg: MvpArg): void {
    const map = this.map;
    if (!map || gl.isContextLost()) return;
    const proj = (map as unknown as { getProjection?: () => { type?: string } }).getProjection?.();
    if (proj?.type === 'globe') {
      if (!this.warnedGlobe) { this.warnedGlobe = true; console.warn('[mobility-3d] globe projection is not supported; layer idle'); }
      return;
    }
    const c = map.getCenter();
    const b = map.getBounds();
    const canvas = map.getCanvas();
    const f = this.frame;
    f.mvp = extractMvp(arg); f.zoom = map.getZoom(); f.center = { lng: c.lng, lat: c.lat };
    f.bounds = { west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() };
    f.width = canvas.clientWidth; f.height = canvas.clientHeight;
    this.renderer.render(f);
    if (this.renderer.animating) map.triggerRepaint();
  }
}
