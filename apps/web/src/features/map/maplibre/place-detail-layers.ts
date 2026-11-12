import type { ExpressionSpecification, Map as MaplibreMap } from "maplibre-gl";

import { KARACHI_LOCALITY_LABELS } from "@/features/map/maplibre/karachi-locality-labels";

const SOURCE = "cc-localities";
const AREA_LAYER = "cc-label-area";
const SECTOR_LAYER = "cc-label-sector";
const POI_LAYER = "cc-label-poi";
const PLACE_LAYER = "cc-label-neighbourhood";

const NAME: ExpressionSpecification = [
  "coalesce",
  ["get", "name_en"],
  ["get", "name:latin"],
  ["get", "name"],
];

const HALO = {
  "text-color": "#1c1917",
  "text-halo-color": "rgba(255,255,255,0.92)",
  "text-halo-width": 1.6,
} as const;

function moveTop(map: MaplibreMap, id: string) {
  if (map.getLayer(id)) map.moveLayer(id);
}

/** Shops and local names start earlier, so a zoomed street is not blank. */
function showPlacesSooner(map: MaplibreMap) {
  const sooner: Array<[string, number]> = [
    ["poi_r1", 13],
    ["poi_r7", 14],
    ["poi_r20", 15],
  ];
  for (const [id, minzoom] of sooner) {
    if (!map.getLayer(id)) continue;
    map.setLayerZoomRange(id, minzoom, 24);
  }
  // The numbered Korangi roads are drawn as one long ribbon. The compact
  // area label replaces that.
  const hideRibbon = [
    "!",
    ["in", "Korangi No", ["coalesce", ["get", "name"], ""]],
  ] as ExpressionSpecification;
  for (const id of ["highway-name-path", "highway-name-minor", "highway-name-major"]) {
    if (!map.getLayer(id)) continue;
    const existing = map.getFilter(id);
    if (JSON.stringify(existing ?? null).includes("Korangi No")) continue;
    try {
      map.setFilter(
        id,
        (existing ? ["all", existing, hideRibbon] : hideRibbon) as never,
      );
    } catch {
      // Keep the original road names if this style rejects the filter.
    }
  }
}

function addLocalityLayers(map: MaplibreMap) {
  if (!map.getSource(SOURCE)) {
    map.addSource(SOURCE, {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: KARACHI_LOCALITY_LABELS.map((place) => ({
          type: "Feature",
          properties: { name: place.name, kind: place.kind },
          geometry: { type: "Point", coordinates: [place.lng, place.lat] },
        })),
      },
    });
  }
  if (!map.getLayer(AREA_LAYER)) {
    map.addLayer({
      id: AREA_LAYER,
      type: "symbol",
      source: SOURCE,
      filter: ["==", ["get", "kind"], "area"],
      minzoom: 12,
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 12, 13, 16, 16],
        "text-padding": 6,
        "text-max-width": 8,
      },
      paint: { ...HALO, "text-color": "#0f3d2e" },
    });
  }
  if (!map.getLayer(SECTOR_LAYER)) {
    map.addLayer({
      id: SECTOR_LAYER,
      type: "symbol",
      source: SOURCE,
      filter: ["==", ["get", "kind"], "sector"],
      minzoom: 15,
      layout: {
        "text-field": ["get", "name"],
        "text-font": ["Noto Sans Regular"],
        "text-size": 11,
        "text-padding": 4,
        "text-max-width": 8,
      },
      paint: HALO,
    });
  }
}

function addTileLabels(map: MaplibreMap) {
  if (!map.getSource("openmaptiles")) return;
  if (!map.getLayer(PLACE_LAYER)) {
    map.addLayer({
      id: PLACE_LAYER,
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "place",
      minzoom: 12,
      filter: [
        "match",
        ["get", "class"],
        ["suburb", "neighbourhood", "quarter", "locality", "hamlet"],
        true,
        false,
      ],
      layout: {
        "text-field": NAME,
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 12, 12, 16, 15],
        "text-padding": 8,
        "text-max-width": 8,
      },
      paint: HALO,
    });
  }
  if (!map.getLayer(POI_LAYER)) {
    map.addLayer({
      id: POI_LAYER,
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "poi",
      minzoom: 14,
      filter: [
        "all",
        ["match", ["geometry-type"], ["Point", "MultiPoint"], true, false],
        ["any", ["has", "name"], ["has", "name_en"], ["has", "name:latin"]],
        ["!", ["has", "rank"]],
      ],
      layout: {
        "text-field": NAME,
        "text-font": ["Noto Sans Italic"],
        "text-size": 11,
        "text-padding": 6,
        "text-max-width": 8,
        "text-anchor": "top",
      },
      paint: HALO,
    });
  }
}

/** Neighbourhood names, markets, and local places. Safe to call more than once. */
export function installPlaceDetailLayers(map: MaplibreMap) {
  try {
    showPlacesSooner(map);
    addLocalityLayers(map);
    addTileLabels(map);
  } catch {
    // A style without the vector source still keeps the map usable.
  }
  moveTop(map, PLACE_LAYER);
  moveTop(map, POI_LAYER);
  moveTop(map, SECTOR_LAYER);
  moveTop(map, AREA_LAYER);
}
