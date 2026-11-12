import L from "leaflet";

/**
 * Esri light gray canvas — clean, professional, no API key (Carto now requires one).
 */
export const LEAFLET_MAP_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";

/** Roads, boundaries & place names on top of the gray base. Also keyless. */
export const LEAFLET_MAP_LABELS_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}";

/** Native tile zoom before Leaflet upscales. */
export const LEAFLET_MAP_MAX_NATIVE_ZOOM = 18;

/** Not used for Esri URLs (no {s} placeholder). Kept for tile layers that need it. */
export const LEAFLET_MAP_SUBDOMAINS = "abcd";

/**
 * Satellite basemap — Esri World Imagery (high-res aerial), plus thin label
 * overlays so roads + place names stay readable. All keyless.
 */
export const SATELLITE_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
export const SATELLITE_ROADS_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}";
export const SATELLITE_PLACES_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";

export const LEAFLET_MAX_ZOOM = 19;

/**
 * Esri World Imagery stays a real photo through this zoom. Past it the
 * same picture is stretched (zoom 20 is a tiny stub) and the pixels split.
 */
export const LEAFLET_SATELLITE_MAX_ZOOM = 17;

/** Shown only if attribution control is enabled; we hide it in product UI. */
export const LEAFLET_TILE_ATTRIBUTION =
  "&copy; OpenStreetMap, &copy; CARTO — Imagery &copy; Esri";

/** Shared MapContainer flags — tuned for smooth, professional interaction. */
export const LEAFLET_MAP_OPTIONS = {
  attributionControl: false,
  zoomControl: true,
  zoomSnap: 0.5,
  zoomDelta: 0.5,
  wheelPxPerZoomLevel: 100,
  minZoom: 11,
  maxZoom: LEAFLET_MAX_ZOOM,
  worldCopyJump: false,
  zoomAnimation: false,
  fadeAnimation: false,
  markerZoomAnimation: false,
  touchZoom: true,
  tapHold: true,
  dragging: true,
  inertia: true,
  inertiaDeceleration: 2800,
  bounceAtZoomLimits: false,
} as const;

/** Karachi metro bounds — keeps the map focused on the city. */
export const KARACHI_MAP_BOUNDS: L.LatLngBoundsExpression = [
  [24.75, 66.85],
  [25.12, 67.45],
];

export const DEFAULT_MAP_CENTER: [number, number] = [24.8607, 67.0011];

/**
 * CommuCircle brand palette for map markers + route line.
 * brand green = #0F5C4C, terracotta accent = #C45C26.
 */
export const MAP_THEME = {
  home: "#0F5C4C",
  destination: "#134e4a",
  stop: "#64748b",
  predefined: "#94a3b8",
  pending: "#0F5C4C",
  routeLine: "#0F5C4C",
  meet: "#2563eb",
  partner: "#3b82f6",
  walkRadius: "#0F5C4C",
} as const;

/** Minimal professional marker — no letter clutter. */
export function mapDotIcon(
  color: string,
  size = 14,
  ring = true,
) {
  const ringClass = ring ? "cc-map-dot--ring" : "";
  return L.divIcon({
    className: "cc-map-dot",
    html: `<span class="cc-map-dot__core ${ringClass}" style="--dot-color:${color};--dot-size:${size}px"></span>`,
    iconSize: [size + 6, size + 6],
    iconAnchor: [(size + 6) / 2, (size + 6) / 2],
  });
}

export function mapEndpointIcon(role: "start" | "end") {
  const color = role === "start" ? MAP_THEME.home : MAP_THEME.destination;
  return mapDotIcon(color, 16, true);
}

export function leafletPinIcon(color: string, label: string, size = 32) {
  if (label.length <= 1 && label !== "•") {
    return mapDotIcon(color, Math.max(12, size - 14), true);
  }
  return L.divIcon({
    className: "cc-map-pin cc-map-pin--legacy",
    html: `<span class="cc-map-pin__bubble" style="--pin-color:${color}">${label}</span><span class="cc-map-pin__tail" style="--pin-color:${color}"></span>`,
    iconSize: [size, size + 10],
    iconAnchor: [size / 2, size + 8],
  });
}

/** Brand boarding pin asset (green teardrop — matches user pin design). */
export const BOARDING_PIN_URL = "/images/map/boarding-pin.svg";

/** Small location pin for predefined boarding stops — clean on mobile & desktop. */
export function predefinedStopIcon() {
  const w = 12;
  const h = 16;
  return L.divIcon({
    className: "cc-map-pin cc-map-pin--boarding",
    html: `<img src="${BOARDING_PIN_URL}" width="${w}" height="${h}" alt="" class="cc-boarding-pin-img" draggable="false" loading="lazy" />`,
    iconSize: [w, h],
    iconAnchor: [w / 2, h],
  });
}

export function stopClusterIcon(count: number, color: string = MAP_THEME.predefined) {
  const label = count > 99 ? "99+" : String(count);
  return L.divIcon({
    className: "cc-map-cluster",
    html: `<span class="cc-map-cluster__bubble" style="--pin-color:${color}">${label}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

export function roadRouteStyle() {
  return {
    casing: {
      color: "#ffffff",
      weight: 10,
      opacity: 0.95,
      lineJoin: "round" as const,
      lineCap: "round" as const,
    },
    line: {
      color: MAP_THEME.routeLine,
      weight: 6,
      opacity: 1,
      lineJoin: "round" as const,
      lineCap: "round" as const,
    },
  };
}
