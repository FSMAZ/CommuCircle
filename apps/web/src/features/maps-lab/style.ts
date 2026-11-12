import type { StyleSpecification } from "maplibre-gl";

export type MapsLabBasemap = "streets" | "satellite";

/** OpenFreeMap Liberty — vector, sharp at every zoom (buildings/roads/POIs). */
export const OPENFREEMAP_LIBERTY =
  "https://tiles.openfreemap.org/styles/liberty";

/** Keyless Esri tiles (Carto now requires an API key). */
const ESRI_STREET_TILES = [
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
];

const ESRI_REFERENCE_TILES = [
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
];

/**
 * Fast detailed raster streets (fallback when vector/Google unavailable).
 * Uses 1x tiles (not @2x) — half the bandwidth, sharper with correct tileSize.
 */
export const MAPS_LAB_STREETS_RASTER: StyleSpecification = {
  version: 8,
  name: "CommuCircle Streets Raster",
  glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
  sources: {
    streets: {
      type: "raster",
      tiles: ESRI_STREET_TILES,
      tileSize: 256,
      attribution: "© Esri",
      maxzoom: 20,
    },
  },
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#e8e6e1" },
    },
    {
      id: "streets-raster",
      type: "raster",
      source: "streets",
      paint: {
        "raster-opacity": 1,
        "raster-fade-duration": 0,
        "raster-resampling": "linear",
      },
    },
  ],
};

/** Esri satellite — multi-host for parallel/fast tile fetch. */
export const MAPS_LAB_SATELLITE_ESRI: StyleSpecification = {
  version: 8,
  name: "CommuCircle Satellite Esri",
  glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
  sources: {
    sat: {
      type: "raster",
      tiles: [
        "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      attribution: "© Esri, Maxar, Earthstar Geographics",
      maxzoom: 19,
    },
    labels: {
      type: "raster",
      tiles: ESRI_REFERENCE_TILES,
      tileSize: 256,
      attribution: "© Esri",
      maxzoom: 20,
    },
  },
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#0b1a12" },
    },
    {
      id: "sat-raster",
      type: "raster",
      source: "sat",
      paint: {
        "raster-opacity": 1,
        "raster-fade-duration": 0,
        "raster-resampling": "linear",
      },
    },
    {
      id: "sat-labels",
      type: "raster",
      source: "labels",
      paint: {
        "raster-opacity": 0.92,
        "raster-fade-duration": 0,
      },
    },
  ],
};

/**
 * Hybrid style: streets + satellite in one document.
 * Toggle is visibility-only → instant Map/Satellite switch, no reload.
 */
export function buildHybridStyle(opts?: {
  streetsTiles?: string | string[];
  satTiles?: string | string[];
  streetsMaxZoom?: number;
  satMaxZoom?: number;
}): StyleSpecification {
  const streetsTiles = opts?.streetsTiles
    ? Array.isArray(opts.streetsTiles)
      ? opts.streetsTiles
      : [opts.streetsTiles]
    : ESRI_STREET_TILES;

  const satTiles = opts?.satTiles
    ? Array.isArray(opts.satTiles)
      ? opts.satTiles
      : [opts.satTiles]
    : [
        "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ];

  return {
    version: 8,
    name: "CommuCircle Hybrid",
    glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
    sources: {
      streets: {
        type: "raster",
        tiles: streetsTiles,
        tileSize: 256,
        attribution: "© Map data providers",
        maxzoom: opts?.streetsMaxZoom ?? 20,
      },
      sat: {
        type: "raster",
        tiles: satTiles,
        tileSize: 256,
        attribution: "© Imagery providers",
        maxzoom: opts?.satMaxZoom ?? 19,
      },
      labels: {
        type: "raster",
        tiles: ESRI_REFERENCE_TILES,
        tileSize: 256,
        attribution: "© Esri",
        maxzoom: 20,
      },
    },
    layers: [
      {
        id: "background",
        type: "background",
        paint: { "background-color": "#e8e6e1" },
      },
      {
        id: "streets-raster",
        type: "raster",
        source: "streets",
        layout: { visibility: "visible" },
        paint: {
          "raster-opacity": 1,
          "raster-fade-duration": 0,
          "raster-resampling": "linear",
        },
      },
      {
        id: "sat-raster",
        type: "raster",
        source: "sat",
        layout: { visibility: "none" },
        paint: {
          "raster-opacity": 1,
          "raster-fade-duration": 0,
          "raster-resampling": "linear",
        },
      },
      {
        id: "sat-labels",
        type: "raster",
        source: "labels",
        layout: { visibility: "none" },
        paint: {
          "raster-opacity": 0.92,
          "raster-fade-duration": 0,
        },
      },
    ],
  };
}

export function applyBasemapVisibility(
  map: {
    getLayer: (id: string) => unknown;
    setLayoutProperty: (id: string, prop: string, value: string) => void;
  },
  basemap: MapsLabBasemap,
) {
  const streets = basemap === "streets";
  const set = (id: string, visible: boolean) => {
    if (!map.getLayer(id)) return;
    map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
  };
  set("streets-raster", streets);
  set("sat-raster", !streets);
  set("sat-labels", !streets);
}

/** @deprecated use hybrid / openfreemap */
export const MAPS_LAB_STREETS = MAPS_LAB_STREETS_RASTER;
export const MAPS_LAB_SATELLITE = MAPS_LAB_SATELLITE_ESRI;
export const MAPS_LAB_RASTER_FALLBACK = MAPS_LAB_STREETS_RASTER;

export function getMapsLabStyle(
  basemap: MapsLabBasemap = "streets",
): StyleSpecification | string {
  const localTiles = process.env.NEXT_PUBLIC_MAPS_TILES_URL?.trim();
  if (localTiles) return localTiles;
  if (basemap === "satellite") return MAPS_LAB_SATELLITE_ESRI;
  // Vector style URL — sharp detail when zooming in
  return OPENFREEMAP_LIBERTY;
}

export const MAPS_LAB_CENTER: [number, number] = [67.05, 24.88];
export const MAPS_LAB_ZOOM = 13.2;
export const MAPS_LAB_MAX_ZOOM = 20;
export const MAPS_LAB_MIN_ZOOM = 5;
