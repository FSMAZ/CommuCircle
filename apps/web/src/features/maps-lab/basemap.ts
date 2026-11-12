import type { Map as MapLibreMap } from "maplibre-gl";

import type { MapsLabBasemap } from "./style";

const SAT_SOURCE = "cc-sat";
const SAT_LAYER = "cc-sat-raster";
const LABEL_SOURCE = "cc-sat-labels";
const LABEL_LAYER = "cc-sat-labels";

const ESRI_TILES = [
  "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
];

const LABEL_TILES = [
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
];

/** Ensure satellite raster layers exist (for vector base styles like OpenFreeMap). */
export function ensureSatelliteLayers(
  map: MapLibreMap,
  satTiles?: string | string[],
) {
  const tiles = satTiles
    ? Array.isArray(satTiles)
      ? satTiles
      : [satTiles]
    : ESRI_TILES;

  if (!map.getSource(SAT_SOURCE)) {
    map.addSource(SAT_SOURCE, {
      type: "raster",
      tiles,
      tileSize: 256,
      maxzoom: 20,
      attribution: "© Imagery providers",
    });
  }
  // Keep sat under route overlays when present
  const beforeId = map.getLayer("cc-route-glow")
    ? "cc-route-glow"
    : undefined;

  if (!map.getLayer(SAT_LAYER)) {
    map.addLayer(
      {
        id: SAT_LAYER,
        type: "raster",
        source: SAT_SOURCE,
        layout: { visibility: "none" },
        paint: {
          "raster-opacity": 1,
          "raster-fade-duration": 0,
          "raster-resampling": "linear",
        },
      },
      beforeId,
    );
  }

  if (!map.getSource(LABEL_SOURCE)) {
    map.addSource(LABEL_SOURCE, {
      type: "raster",
      tiles: LABEL_TILES,
      tileSize: 256,
      maxzoom: 20,
      attribution: "© OpenStreetMap © CARTO",
    });
  }
  if (!map.getLayer(LABEL_LAYER)) {
    map.addLayer(
      {
        id: LABEL_LAYER,
        type: "raster",
        source: LABEL_SOURCE,
        layout: { visibility: "none" },
        paint: {
          "raster-opacity": 0.92,
          "raster-fade-duration": 0,
        },
      },
      beforeId,
    );
  }
}

function setVis(
  map: MapLibreMap,
  id: string,
  visible: boolean,
) {
  if (!map.getLayer(id)) return;
  map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
}

/**
 * Instant basemap switch — toggles layer visibility only (no setStyle).
 * Works for hybrid raster styles and OpenFreeMap + injected sat layers.
 */
export function setBasemapVisible(
  map: MapLibreMap,
  basemap: MapsLabBasemap,
  mode: "hybrid" | "vector",
) {
  const streets = basemap === "streets";

  if (mode === "hybrid") {
    setVis(map, "streets-raster", streets);
    setVis(map, "sat-raster", !streets);
    setVis(map, "sat-labels", !streets);
    return;
  }

  // Vector base: hide map style layers under satellite; keep cc-* overlays
  const style = map.getStyle();
  for (const layer of style?.layers ?? []) {
    if (layer.id === SAT_LAYER || layer.id === LABEL_LAYER) continue;
    if (layer.id.startsWith("cc-")) continue;
    try {
      map.setLayoutProperty(
        layer.id,
        "visibility",
        streets ? "visible" : "none",
      );
    } catch {
      /* ignore */
    }
  }

  setVis(map, SAT_LAYER, !streets);
  setVis(map, LABEL_LAYER, !streets);
}

/** Warm satellite tiles for current viewport (background fetch). */
export function prefetchSatelliteViewport(map: MapLibreMap) {
  try {
    const z = Math.min(Math.max(Math.floor(map.getZoom()), 12), 17);
    const bounds = map.getBounds();
    const n = Math.pow(2, z);
    const toTile = (lng: number, lat: number) => {
      const x = Math.floor(((lng + 180) / 360) * n);
      const latRad = (lat * Math.PI) / 180;
      const y = Math.floor(
        ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) /
          2) *
          n,
      );
      return { x, y };
    };
    const a = toTile(bounds.getWest(), bounds.getNorth());
    const b = toTile(bounds.getEast(), bounds.getSouth());
    const x0 = Math.max(0, Math.min(a.x, b.x) - 1);
    const x1 = Math.min(n - 1, Math.max(a.x, b.x) + 1);
    const y0 = Math.max(0, Math.min(a.y, b.y) - 1);
    const y1 = Math.min(n - 1, Math.max(a.y, b.y) + 1);

    let count = 0;
    for (let x = x0; x <= x1 && count < 24; x++) {
      for (let y = y0; y <= y1 && count < 24; y++) {
        const url = `https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
        const img = new Image();
        img.decoding = "async";
        img.src = url;
        count++;
      }
    }
  } catch {
    /* ignore */
  }
}
