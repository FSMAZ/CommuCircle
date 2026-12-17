"use client";

import { useEffect, useMemo, useRef } from "react";

import type { StopCluster } from "@/features/geo/cluster-stops";
import {
  MaplibreCanvas,
  useMaplibre,
} from "@/features/map/maplibre/maplibre-canvas";
import type { AreaPeer } from "@/features/discovery/discovery-api";
import { zonesAlong } from "@/features/map/hex-cell";
import {
  FitBounds,
  LineLayer,
  PinMarker,
  ZoneLayer,
} from "@/features/map/maplibre/maplibre-layers";
import type { LatLng } from "@/features/map/types";
import type { RouteStop } from "@/features/onboarding/corridor-engine";
import { cityMapFrame, nearestCity } from "@/features/onboarding/pakistan-geo";
import { decodePolylineToLatLng } from "@/features/routes/polyline";
import type { PredefinedStopMarker } from "@/features/routes/map/leaflet-route-map";
import type { PlacePoint, RouteDraft } from "@/features/routes/types";

function ReleaseMapBounds() {
  const ctx = useMaplibre();
  useEffect(() => {
    if (!ctx) return;
    ctx.map.setMaxBounds(null);
  }, [ctx]);
  return null;
}

type MemberMaplibreMapProps = {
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
  stopClusters?: StopCluster[];
  onAddPredefinedStop?: (id: string) => void;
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
  /** Cars or riders whose route crosses this corridor. */
  areaPeople?: AreaPeer[];
  /** Open a live chat with the person on this pin. */
  onContactPerson?: (person: AreaPeer) => void;
};

function toLatLng(pair: [number, number]): LatLng {
  return { lat: pair[0], lng: pair[1] };
}

function ViewportReporter({
  onViewportChange,
}: {
  onViewportChange?: MemberMaplibreMapProps["onViewportChange"];
}) {
  const ctx = useMaplibre();
  const onChangeRef = useRef(onViewportChange);
  onChangeRef.current = onViewportChange;

  useEffect(() => {
    if (!ctx || !onChangeRef.current) return;
    const { map } = ctx;
    let debounce = 0;
    const report = () => {
      const el = map.getContainer();
      if (!el || el.offsetWidth < 8 || el.offsetHeight < 8) return;
      const bounds = map.getBounds();
      onChangeRef.current?.({
        minLat: bounds.getSouth(),
        maxLat: bounds.getNorth(),
        minLng: bounds.getWest(),
        maxLng: bounds.getEast(),
        zoom: map.getZoom(),
        widthPx: el.offsetWidth,
        heightPx: el.offsetHeight,
      });
    };
    const later = () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(report, 180);
    };
    const first = window.setTimeout(report, 120);
    map.on("moveend", later);
    map.on("zoomend", report);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(debounce);
      map.off("moveend", later);
      map.off("zoomend", report);
    };
  }, [ctx]);

  return null;
}

/** Free MapLibre map for the Circler route builder. */
export function MemberMaplibreMap({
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
  areaPeople = [],
  onContactPerson,
}: MemberMaplibreMapProps) {
  const activeStops = draft.stops.filter((stop) => stop.address.trim());
  const road = useMemo(() => {
    if (!draft.encodedPolyline) return [] as LatLng[];
    const decoded = decodePolylineToLatLng(draft.encodedPolyline);
    return decoded.length >= 2 ? decoded.map(toLatLng) : [];
  }, [draft.encodedPolyline]);

  const anchors = useMemo(() => {
    const points: LatLng[] = [];
    if (draft.home) points.push({ lat: draft.home.lat, lng: draft.home.lng });
    for (const stop of activeStops) {
      points.push({ lat: stop.lat, lng: stop.lng });
    }
    if (draft.destination) {
      points.push({ lat: draft.destination.lat, lng: draft.destination.lng });
    }
    return points;
  }, [draft.home, draft.destination, activeStops]);

  const line = road.length >= 2 ? road : anchors;
  const frame = useMemo(() => cityMapFrame(cityId), [cityId]);
  const areaZones = useMemo(
    () => zonesAlong(line.length >= 2 ? line : anchors),
    [line, anchors],
  );
  const fitPoints = useMemo(
    () => [
      { lat: frame.bounds[0][0], lng: frame.bounds[0][1] },
      { lat: frame.bounds[1][0], lng: frame.bounds[1][1] },
    ],
    [frame],
  );

  return (
    <div className="relative h-full w-full">
      <p className="pointer-events-none absolute top-3 right-3 z-10 rounded-full bg-white/95 px-3 py-1 text-[12px] font-medium text-[#0F5C4C] shadow">
        {frame.name}
      </p>
      <MaplibreCanvas
        className="h-full w-full"
        defaultCenter={{ lat: frame.center[0], lng: frame.center[1] }}
        defaultGoogleZoom={11}
        onClick={pickMode ? onMapPick : undefined}
      >
        <ReleaseMapBounds />
        {areaZones.length ? <ZoneLayer zones={areaZones} /> : null}
        {line.length >= 2 ? (
          <LineLayer
            path={line}
            color="#0B6E4F"
            width={5}
            dashed={road.length < 2}
            cased={road.length >= 2}
          />
        ) : null}
        {stopClusters.map((cluster) => (
          <PinMarker
            key={cluster.id}
            position={{ lat: cluster.lat, lng: cluster.lng }}
            label={String(cluster.count)}
            color="#C45C26"
            scale={16}
            title={`${cluster.count} stops in this area`}
          />
        ))}
        {predefinedStops.map((stop) => (
          <PinMarker
            key={stop.id}
            position={{ lat: stop.lat, lng: stop.lng }}
            label=""
            color="#0B6E4F"
            scale={7}
            title={stop.label}
            onClick={() => onAddPredefinedStop?.(stop.id)}
          />
        ))}
        {areaPeople.map((person) => (
          <PinMarker
            key={person.id}
            position={{ lat: person.lat, lng: person.lng }}
            label={person.name}
            color={person.kind === "rider" ? "#1D4ED8" : "#0F5C4C"}
            variant={person.kind === "rider" ? "rider" : "car"}
            anchor="center"
            title={`Contact ${person.name}`}
            onClick={() => {
              if (pickMode) return;
              onContactPerson?.(person);
            }}
          />
        ))}
        {draft.home ? (
          <PinMarker
            position={{ lat: draft.home.lat, lng: draft.home.lng }}
            label="Start"
            color="#0F5C4C"
            variant="start"
            anchor="bottom"
            title={draft.home.address}
            draggable={Boolean(onHomeMove && !pickMode)}
            onDragEnd={(point) =>
              onHomeMove?.({ ...draft.home!, lat: point.lat, lng: point.lng })
            }
          />
        ) : null}
        {activeStops.map((stop, index) => (
          <PinMarker
            key={stop.clientId}
            position={{ lat: stop.lat, lng: stop.lng }}
            label={String(index + 1)}
            color="#1F2937"
            scale={14}
            title={stop.address}
            draggable={Boolean(onStopMove && !pickMode)}
            onDragEnd={(point) =>
              onStopMove?.(stop.clientId, {
                ...stop,
                lat: point.lat,
                lng: point.lng,
              })
            }
          />
        ))}
        {draft.destination ? (
          <PinMarker
            position={{
              lat: draft.destination.lat,
              lng: draft.destination.lng,
            }}
            label="End"
            color="#C45C26"
            variant="end"
            anchor="bottom"
            offset={[26, 0]}
            title={draft.destination.address}
            draggable={Boolean(onDestinationMove && !pickMode)}
            onDragEnd={(point) =>
              onDestinationMove?.({
                ...draft.destination!,
                lat: point.lat,
                lng: point.lng,
              })
            }
          />
        ) : null}
        {pendingPick ? (
          <PinMarker
            position={{ lat: pendingPick.lat, lng: pendingPick.lng }}
            label="•"
            color="#B45309"
            scale={14}
            title="Selected location"
          />
        ) : null}
        <FitBounds points={fitPoints} padding={36} maxGoogleZoom={12} />
        <ViewportReporter onViewportChange={onViewportChange} />
      </MaplibreCanvas>
      {routeLoading ? (
        <p className="pointer-events-none absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[12px] font-medium text-[#0B6E4F] shadow">
          Drawing road route…
        </p>
      ) : routeProvider === "fallback" && road.length < 2 ? (
        <p className="pointer-events-none absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[12px] text-[#92400E] shadow">
          Road routing is off — the line is a straight guide.
        </p>
      ) : null}
    </div>
  );
}

/** Home-dashboard corridor preview on the same free map. */
export function MaplibreCorridorMap({
  stops,
  routePath,
  className,
  mapPickEnabled = false,
  onMapPick,
  emptyLabel = "Pick start and destination to preview the route",
  cityId = null,
}: {
  stops: RouteStop[];
  routePath?: Array<[number, number]>;
  className?: string;
  mapPickEnabled?: boolean;
  onMapPick?: (lat: number, lng: number) => void;
  emptyLabel?: string;
  cityId?: string | null;
}) {
  const anchors = stops.map((stop) => ({ lat: stop.lat, lng: stop.lng }));
  const anchorLat = anchors[0]?.lat;
  const anchorLng = anchors[0]?.lng;
  const frame = useMemo(
    () =>
      cityMapFrame(
        cityId ??
          (anchorLat != null && anchorLng != null
            ? nearestCity(anchorLat, anchorLng)?.id
            : null),
      ),
    [cityId, anchorLat, anchorLng],
  );
  const road = (routePath ?? []).map(toLatLng);
  const line = road.length >= 2 ? road : anchors;

  return (
    <div className={`relative h-full min-h-[220px] w-full ${className ?? ""}`}>
      <MaplibreCanvas
        className="h-full w-full"
        defaultCenter={{ lat: frame.center[0], lng: frame.center[1] }}
        defaultGoogleZoom={11}
        onClick={
          mapPickEnabled && onMapPick
            ? (point) => onMapPick(point.lat, point.lng)
            : undefined
        }
      >
        <ReleaseMapBounds />
        {line.length >= 2 ? (
          <LineLayer
            path={line}
            color="#0B6E4F"
            width={5}
            dashed={road.length < 2}
            cased={road.length >= 2}
          />
        ) : null}
        {stops.map((stop, index) => (
          <PinMarker
            key={stop.id}
            position={{ lat: stop.lat, lng: stop.lng }}
            label={
              stop.role === "start"
                ? "Start"
                : stop.role === "end"
                  ? "End"
                  : String(index)
            }
            color={stop.role === "end" ? "#C45C26" : "#0F5C4C"}
            variant={
              stop.role === "start"
                ? "start"
                : stop.role === "end"
                  ? "end"
                  : "point"
            }
            anchor={
              stop.role === "start" || stop.role === "end" ? "bottom" : "center"
            }
            offset={stop.role === "end" ? [26, 0] : undefined}
            scale={14}
            title={stop.name}
          />
        ))}
        <FitBounds
          points={[
            { lat: frame.bounds[0][0], lng: frame.bounds[0][1] },
            { lat: frame.bounds[1][0], lng: frame.bounds[1][1] },
          ]}
          padding={36}
          maxGoogleZoom={12}
        />
      </MaplibreCanvas>
      <p className="pointer-events-none absolute top-3 right-3 z-10 rounded-full bg-white/95 px-3 py-1 text-[12px] font-medium text-[#0F5C4C] shadow">
        {frame.name}
      </p>
      {stops.length < 2 ? (
        <p className="pointer-events-none absolute inset-x-3 bottom-3 rounded-[14px] bg-white/95 px-3 py-2 text-center text-[12px] text-[var(--color-fg-muted)] shadow">
          {emptyLabel}
        </p>
      ) : null}
    </div>
  );
}
