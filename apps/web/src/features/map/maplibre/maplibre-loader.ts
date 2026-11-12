/**
 * Lazy, client-only MapLibre loader.
 *
 * `maplibre-gl` is imported dynamically so it never runs during SSR and is
 * only downloaded by screens that actually show a map. The worker is served
 * from our own origin (copied by `scripts/copy-maplibre-worker.mjs`).
 */

export type MaplibreLib = typeof import("maplibre-gl");

export const MAPLIBRE_WORKER_PATH = "/vendor/maplibre/maplibre-gl-worker.mjs";

let loading: Promise<MaplibreLib> | null = null;

export function loadMaplibre(): Promise<MaplibreLib> {
  if (!loading) {
    loading = import("maplibre-gl")
      .then((lib) => {
        // Version query busts caches when the pinned package is upgraded.
        lib.setWorkerUrl(`${MAPLIBRE_WORKER_PATH}?v=${lib.getVersion()}`);
        return lib;
      })
      .catch((error: unknown) => {
        loading = null; // allow a later retry
        throw error;
      });
  }
  return loading;
}

/** MapLibre 6 renders with WebGL 2. Probe before constructing a map. */
export function supportsWebGL2(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}

/**
 * Google and MapLibre zoom levels differ by one (256 px vs 512 px tiles).
 * Existing screens were tuned with Google zoom values; convert them so the
 * initial framing looks the same.
 */
export function fromGoogleZoom(googleZoom: number): number {
  return Math.max(0, googleZoom - 1);
}
