"use client";

import L from "leaflet";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  MIN_BOARDING_PIN_ZOOM,
} from "@/features/geo/cluster-stops";
import { cityMapFrame } from "@/features/onboarding/pakistan-geo";
import { decodePolylineToLatLng } from "@/features/routes/polyline";
import type { PlacePoint, RouteDraft } from "@/features/routes/types";
import {
  MapInvalidateSize,
  MapPickCursor,
} from "@/features/routes/map/leaflet-map-utils";
import { ProfessionalBasemapLayers } from "@/features/routes/map/professional-basemap-layers";
import {
  LEAFLET_MAP_OPTIONS,
  LEAFLET_MAX_ZOOM,
  LEAFLET_SATELLITE_MAX_ZOOM,
  MAP_THEME,
  SATELLITE_TILES,
  SATELLITE_ROADS_TILES,
  SATELLITE_PLACES_TILES,
  leafletPinIcon,
  mapEndpointIcon,
  predefinedStopIcon,
  roadRouteStyle,
} from "@/features/routes/map/leaflet-map-shared";

import "leaflet/dist/leaflet.css";
import "@/features/routes/map/route-map.css";

export type RouteGeometry = {
  encodedPolyline: string | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
};

export type PredefinedStopMarker = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  sublabel?: string;
};

export type StopClusterMarker = {
  id: string;
  lat: number;
  lng: number;
  count: number;
};

type LeafletRouteMapProps = {
  draft: RouteDraft;
  pickMode: "home" | "destination" | "pickup" | "dropoff" | null;
  onMapPick: (point: { lat: number; lng: number }) => void;
  onHomeMove?: (place: PlacePoint) => void;
  onDestinationMove?: (place: PlacePoint) => void;
  onStopMove?: (clientId: string, place: PlacePoint) => void;
  pendingPick?: { lat: number; lng: number } | null;
  routeLoading?: boolean;
  routeProvider?: "osrm" | "fallback" | null;
  predefinedStops?: PredefinedStopMarker[];
  stopClusters?: StopClusterMarker[];
  onAddPredefinedStop?: (id: string) => void;
  onClusterClick?: (cluster: StopClusterMarker) => void;
  onViewportChange?: (bbox: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
    zoom: number;
    widthPx: number;
    heightPx: number;
  }) => void;
  /** User's city. The map opens on that city and stays there. */
  cityId?: string | null;
};

function MapClickHandler({
  enabled,
  onPick,
}: {
  enabled: boolean;
  onPick: (lat: number, lng: number) => void;
}) {
  const map = useMap();
  useEffect(() => {
    if (!enabled) return;
    const handler = (event: L.LeafletMouseEvent) => {
      onPick(event.latlng.lat, event.latlng.lng);
    };
    map.on("click", handler);
    return () => {
      map.off("click", handler);
    };
  }, [enabled, map, onPick]);
  return null;
}

/**
 * Fits the map to the corridor ONCE per structural change (home / destination /
 * stop coordinates). It deliberately ignores route-polyline updates and any
 * manual zoom/pan the user performs, so the view never "snaps back" while they
 * interact with the map.
 */
function FitBounds({
  points,
  fitKey,
}: {
  points: Array<[number, number]>;
  fitKey: string;
}) {
  const map = useMap();
  const lastKey = useRef<string | null>(null);
  useEffect(() => {
    if (!points.length) return;
    if (lastKey.current === fitKey) return;
    const el = map.getContainer?.();
    if (!el || !el.isConnected || el.offsetWidth < 8 || el.offsetHeight < 8) {
      return;
    }
    lastKey.current = fitKey;
    try {
      const padY = Math.min(72, Math.round(el.offsetHeight * 0.08));
      const padX = Math.min(72, Math.round(el.offsetWidth * 0.06));
      map.fitBounds(L.latLngBounds(points), {
        padding: [padY, padX],
        maxZoom: 12,
        animate: false,
      });
    } catch {
      lastKey.current = null;
    }
  }, [map, points, fitKey]);
  return null;
}

function SatelliteZoomCap({ active }: { active: boolean }) {
  const map = useMap();
  useEffect(() => {
    const cap = active ? LEAFLET_SATELLITE_MAX_ZOOM : LEAFLET_MAX_ZOOM;
    map.setMaxZoom(cap);
    if (map.getZoom() > cap) map.setZoom(cap);
  }, [map, active]);
  return null;
}

function ZoomBoardingHint() {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useEffect(() => {
    const sync = () => setZoom(map.getZoom());
    map.on("zoomend", sync);
    sync();
    return () => {
      map.off("zoomend", sync);
    };
  }, [map]);
  if (zoom >= MIN_BOARDING_PIN_ZOOM) return null;
  return (
    <div className="cc-map-route-status cc-map-route-status--loading">
      Thora zoom in karein — stops yahan dikhengi (zoom {MIN_BOARDING_PIN_ZOOM}+)
    </div>
  );
}

function MapViewportReporter({
  onViewportChange,
}: {
  onViewportChange?: (bbox: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
    zoom: number;
    widthPx: number;
    heightPx: number;
  }) => void;
}) {
  const map = useMap();
  const onChangeRef = useRef(onViewportChange);
  onChangeRef.current = onViewportChange;

  useEffect(() => {
    if (!onViewportChange) return;
    let debounce: ReturnType<typeof setTimeout> | null = null;
    const report = () => {
      const el = map.getContainer?.();
      if (!el || !el.isConnected || el.offsetWidth < 8 || el.offsetHeight < 8) {
        return;
      }
      try {
        const b = map.getBounds();
        onChangeRef.current?.({
          minLat: b.getSouth(),
          maxLat: b.getNorth(),
          minLng: b.getWest(),
          maxLng: b.getEast(),
          zoom: map.getZoom(),
          widthPx: el.offsetWidth,
          heightPx: el.offsetHeight,
        });
      } catch {
        /* map pane not ready */
      }
    };
    const debounced = () => {
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(report, 180);
    };
    const t = window.setTimeout(report, 120);
    map.on("moveend", debounced);
    map.on("zoomend", report);
    return () => {
      window.clearTimeout(t);
      if (debounce) clearTimeout(debounce);
      map.off("moveend", debounced);
      map.off("zoomend", report);
    };
  }, [map, onViewportChange]);
  return null;
}

function isRoadGeometry(
  encodedPolyline: string | null | undefined,
): boolean {
  if (!encodedPolyline) return false;
  return decodePolylineToLatLng(encodedPolyline).length >= 2;
}

export function LeafletRouteMap({
  draft,
  pickMode,
  onMapPick,
  onHomeMove,
  onDestinationMove,
  onStopMove,
  pendingPick = null,
  routeLoading = false,
  routeProvider = null,
  predefinedStops = [],
  stopClusters = [],
  onAddPredefinedStop,
  onViewportChange,
  cityId = null,
}: LeafletRouteMapProps) {
  const activeStops = draft.stops.filter((s) => s.address.trim());
  const frame = useMemo(() => cityMapFrame(cityId), [cityId]);

  const routePath = useMemo(() => {
    if (isRoadGeometry(draft.encodedPolyline)) {
      return decodePolylineToLatLng(draft.encodedPolyline!);
    }
    return [] as Array<[number, number]>;
  }, [draft.encodedPolyline]);

  const markerPoints = useMemo(() => {
    const pts: Array<[number, number]> = [];
    if (draft.home) pts.push([draft.home.lat, draft.home.lng]);
    activeStops.forEach((stop) => pts.push([stop.lat, stop.lng]));
    if (draft.destination) pts.push([draft.destination.lat, draft.destination.lng]);
    return pts;
  }, [draft.home, draft.destination, activeStops]);

  const previewPath =
    markerPoints.length >= 2 ? markerPoints : ([] as Array<[number, number]>);
  const hasRoadRoute = routePath.length >= 2;
  const showPreview =
    !hasRoadRoute && previewPath.length >= 2 && markerPoints.length >= 2;
  const showRoad = hasRoadRoute;

  const fitKey = frame.cityId;
  const fitPoints = useMemo(
    () => [frame.bounds[0], frame.bounds[1]] as Array<[number, number]>,
    [frame],
  );
  const center = frame.center;

  const styles = roadRouteStyle();
  const previewStyle = {
    color: MAP_THEME.routeLine,
    weight: 4,
    opacity: 0.55,
    dashArray: "10 14",
    lineJoin: "round" as const,
    lineCap: "round" as const,
    className: "cc-route-preview",
  };

  // Basemap: brand-tinted street map (default) or satellite. Satellite layers
  // mount lazily on first switch, then stay mounted so toggling is instant.
  const [basemap, setBasemap] = useState<"map" | "satellite">("map");
  const [satReady, setSatReady] = useState(false);
  const isSat = basemap === "satellite";

  return (
    <div className="cc-map-wrap relative h-full w-full">
      <p className="pointer-events-none absolute right-3 top-3 z-[500] rounded-full bg-white/95 px-3 py-1 text-[12px] font-medium text-[#0F5C4C] shadow">
        {frame.name}
      </p>
      <MapContainer
        center={center}
        zoom={11}
        scrollWheelZoom
        className="cc-route-map h-full w-full"
        {...LEAFLET_MAP_OPTIONS}
        minZoom={9}
      >
      <ProfessionalBasemapLayers opacity={isSat ? 0 : 1} zIndex={1} />
      {satReady ? (
        <>
          <TileLayer
            url={SATELLITE_TILES}
            maxZoom={LEAFLET_SATELLITE_MAX_ZOOM}
            maxNativeZoom={LEAFLET_SATELLITE_MAX_ZOOM}
            keepBuffer={4}
            updateWhenIdle
            updateWhenZooming={false}
            opacity={isSat ? 1 : 0}
            zIndex={2}
          />
          <TileLayer
            url={SATELLITE_ROADS_TILES}
            maxZoom={LEAFLET_SATELLITE_MAX_ZOOM}
            maxNativeZoom={LEAFLET_SATELLITE_MAX_ZOOM}
            keepBuffer={4}
            updateWhenIdle
            updateWhenZooming={false}
            opacity={isSat ? 1 : 0}
            zIndex={3}
          />
          <TileLayer
            url={SATELLITE_PLACES_TILES}
            maxZoom={LEAFLET_SATELLITE_MAX_ZOOM}
            maxNativeZoom={LEAFLET_SATELLITE_MAX_ZOOM}
            keepBuffer={4}
            updateWhenIdle
            updateWhenZooming={false}
            opacity={isSat ? 1 : 0}
            zIndex={4}
          />
        </>
      ) : null}
      <MapInvalidateSize />
      <SatelliteZoomCap active={isSat} />
      <MapPickCursor active={Boolean(pickMode)} />
      <MapViewportReporter onViewportChange={onViewportChange} />
      <ZoomBoardingHint />
      <MapClickHandler
        enabled={Boolean(pickMode)}
        onPick={(lat, lng) => onMapPick({ lat, lng })}
      />
      {showPreview ? (
        <Polyline positions={previewPath} pathOptions={previewStyle} />
      ) : null}
      {showRoad ? (
        <>
          <Polyline
            positions={routePath}
            pathOptions={{ ...styles.casing, className: "cc-route-road" }}
          />
          <Polyline
            positions={routePath}
            pathOptions={{ ...styles.line, className: "cc-route-road" }}
          />
        </>
      ) : null}
      <FitBounds
        points={fitPoints.length ? fitPoints : [center]}
        fitKey={fitKey || "center"}
      />
      {predefinedStops.map((stop) => (
        <Marker
          key={`pd-${stop.id}`}
          position={[stop.lat, stop.lng]}
          icon={predefinedStopIcon()}
          eventHandlers={{
            click: () => onAddPredefinedStop?.(stop.id),
          }}
        >
          <Popup closeButton={false}>
            <div className="cc-map-pop">
              <p className="cc-map-pop__title">{stop.label}</p>
              {stop.sublabel ? (
                <p className="cc-map-pop__sub">{stop.sublabel}</p>
              ) : null}
              <p className="cc-map-pop__hint">CommuCircle stop — tap to add</p>
              <button
                type="button"
                className="cc-map-pop__btn"
                onClick={() => onAddPredefinedStop?.(stop.id)}
              >
                + Add to route
              </button>
            </div>
          </Popup>
        </Marker>
      ))}

      {pendingPick ? (
        <Marker
          position={[pendingPick.lat, pendingPick.lng]}
          icon={leafletPinIcon(MAP_THEME.pending, "•", 28)}
        />
      ) : null}
      {draft.home ? (
        <Marker
          position={[draft.home.lat, draft.home.lng]}
          icon={mapEndpointIcon("start")}
          draggable={Boolean(onHomeMove && !pickMode)}
          eventHandlers={{
            dragend: (event) => {
              const marker = event.target;
              const { lat, lng } = marker.getLatLng();
              onHomeMove?.({ ...draft.home!, lat, lng });
            },
          }}
        />
      ) : null}
      {activeStops.map((stop, index) => (
        <Marker
          key={stop.clientId}
          position={[stop.lat, stop.lng]}
          icon={leafletPinIcon(MAP_THEME.stop, String(index + 1))}
          draggable={Boolean(onStopMove && !pickMode)}
          eventHandlers={{
            dragend: (event) => {
              const marker = event.target;
              const { lat, lng } = marker.getLatLng();
              onStopMove?.(stop.clientId, { ...stop, lat, lng });
            },
          }}
        />
      ))}
      {draft.destination ? (
        <Marker
          position={[draft.destination.lat, draft.destination.lng]}
          icon={mapEndpointIcon("end")}
          draggable={Boolean(onDestinationMove && !pickMode)}
          eventHandlers={{
            dragend: (event) => {
              const marker = event.target;
              const { lat, lng } = marker.getLatLng();
              onDestinationMove?.({ ...draft.destination!, lat, lng });
            },
          }}
        />
      ) : null}
      {routeLoading ? (
        <div className="cc-map-route-status cc-map-route-status--loading">
          Drawing road route…
        </div>
      ) : routeProvider === "fallback" && !showRoad ? (
        <div className="cc-map-route-status cc-map-route-status--warn">
          Road routing unavailable — adjust pins or retry
        </div>
      ) : null}
      </MapContainer>

      {/* Map / Satellite toggle — Google-style, brand colours */}
      <div className="cc-basemap-toggle" role="group" aria-label="Base map">
        <button
          type="button"
          className={`cc-basemap-toggle__btn${!isSat ? " is-active" : ""}`}
          aria-pressed={!isSat}
          onClick={() => setBasemap("map")}
        >
          Map
        </button>
        <button
          type="button"
          className={`cc-basemap-toggle__btn${isSat ? " is-active" : ""}`}
          aria-pressed={isSat}
          onClick={() => {
            setSatReady(true);
            setBasemap("satellite");
          }}
        >
          Satellite
        </button>
      </div>
    </div>
  );
}
