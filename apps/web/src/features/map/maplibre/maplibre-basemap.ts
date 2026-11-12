import type { Map as MaplibreMap } from "maplibre-gl";

import { installPlaceDetailLayers } from "@/features/map/maplibre/place-detail-layers";

/** Street map (labels on) or satellite imagery with place names on top. */
export type MapBasemap = "map" | "satellite";

const SAT_SOURCE = "cc-sat";
const SAT_LAYER = "cc-sat-raster";
const ROAD_SOURCE = "cc-sat-roads";
const ROAD_LAYER = "cc-sat-roads";
const PLACE_SOURCE = "cc-sat-places";
const PLACE_LAYER = "cc-sat-places";

/** Street style stays sharp at this zoom. Vector tiles, not a photo. */
export const STREET_MAX_ZOOM = 20;

/**
 * Last Esri World Imagery zoom that is still a real photo over Karachi.
 * 18–19 are the same picture stretched, and 20 is a tiny stub, so the
 * pixels split if the camera is allowed past this.
 */
export const SATELLITE_MAX_ZOOM = 17;

const ESRI_IMAGERY =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const ESRI_ROADS =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}";
const ESRI_PLACES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";

/** First basemap label. Route lines and hexes are inserted before this so names stay readable. */
export function labelAnchor(map: MaplibreMap): string | undefined {
  const layers = map.getStyle()?.layers ?? [];
  return layers.find(
    (layer) => layer.type === "symbol" && !layer.id.startsWith("cc-"),
  )?.id;
}

function addRaster(
  map: MaplibreMap,
  sourceId: string,
  layerId: string,
  tiles: string,
  attribution: string,
  beforeId?: string,
) {
  if (!map.getSource(sourceId)) {
    map.addSource(sourceId, {
      type: "raster",
      tiles: [tiles],
      tileSize: 256,
      maxzoom: SATELLITE_MAX_ZOOM,
      attribution,
    });
  }
  if (!map.getLayer(layerId)) {
    map.addLayer(
      {
        id: layerId,
        type: "raster",
        source: sourceId,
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
}

/** Imagery under the vector map; road and place rasters stay hidden until Satellite is on. */
export function ensureSatelliteBasemap(map: MaplibreMap) {
  const first = map.getStyle()?.layers?.[0]?.id;
  addRaster(
    map,
    SAT_SOURCE,
    SAT_LAYER,
    ESRI_IMAGERY,
    "© Esri, Maxar, Earthstar Geographics",
    first,
  );
  addRaster(
    map,
    ROAD_SOURCE,
    ROAD_LAYER,
    ESRI_ROADS,
    "© Esri",
  );
  addRaster(
    map,
    PLACE_SOURCE,
    PLACE_LAYER,
    ESRI_PLACES,
    "© Esri",
  );
}

function setVisible(map: MaplibreMap, id: string, visible: boolean) {
  if (!map.getLayer(id)) return;
  map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
}

/**
 * Swap the basemap without reloading the style, so hexes, the route, and pins stay.
 * Flat buildings only: the 3D layer makes a zoomed street look muddy.
 */
export function applyBasemap(map: MaplibreMap, basemap: MapBasemap) {
  ensureSatelliteBasemap(map);
  const satellite = basemap === "satellite";
  for (const layer of map.getStyle()?.layers ?? []) {
    if (layer.id.startsWith("cc-")) continue;
    const visible = layer.id === "building-3d" ? false : !satellite;
    try {
      map.setLayoutProperty(layer.id, "visibility", visible ? "visible" : "none");
    } catch {
      // A layer can reject visibility; the rest of the style still switches.
    }
  }
  setVisible(map, SAT_LAYER, satellite);
  setVisible(map, ROAD_LAYER, satellite);
  setVisible(map, PLACE_LAYER, satellite);
  const cap = satellite ? SATELLITE_MAX_ZOOM : STREET_MAX_ZOOM;
  map.setMaxZoom(cap);
  if (map.getZoom() > cap) {
    map.easeTo({ zoom: cap, duration: 280 });
  }
  if (satellite) {
    if (map.getLayer(ROAD_LAYER)) map.moveLayer(ROAD_LAYER);
    if (map.getLayer(PLACE_LAYER)) map.moveLayer(PLACE_LAYER);
  }
  installPlaceDetailLayers(map);
  raiseDrawnRoute(map);
}

/** Keep the driving line above imagery and hexes so it stays the thing you follow. */
function raiseDrawnRoute(map: MaplibreMap) {
  for (const layer of map.getStyle()?.layers ?? []) {
    if (!layer.id.includes("cc-line")) continue;
    try {
      map.moveLayer(layer.id);
    } catch {
      // The layer can disappear between the read and the move.
    }
  }
}
