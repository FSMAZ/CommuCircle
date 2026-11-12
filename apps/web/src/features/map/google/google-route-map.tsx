"use client";

import { Map, useMap, type MapMouseEvent } from "@vis.gl/react-google-maps";
import { useEffect, useMemo, useRef } from "react";

import { GoogleZoneLayer } from "@/features/map/google/google-zone-layer";
import { zonesForPoints } from "@/features/map/hex-cell";
import { getMaps } from "@/features/map/google/google-maps";
import { MapControls } from "@/features/map/google/map-controls";
import { resolveRoutePath } from "@/features/map/polyline";
import { DEFAULT_MAP_CENTER, type RouteGeometry } from "@/features/map/types";
import type { PlacePoint, RouteDraft } from "@/features/routes/types";

export type RouteMapProps = {
  draft: RouteDraft;
  onGeometry: (patch: RouteGeometry) => void;
  pickMode: "home" | "destination" | "pickup" | "dropoff" | null;
  onMapPick: (point: { lat: number; lng: number }) => void;
  /** Drag markers to edit stops (daily path planner). */
  editable?: boolean;
  onHomeMove?: (place: PlacePoint) => void;
  onDestinationMove?: (place: PlacePoint) => void;
  onStopMove?: (clientId: string, place: PlacePoint) => void;
  showTraffic?: boolean;
  /** Compact controls when sheet height differs. */
  controlsClassName?: string;
  /** Fixed-centre adjust. Fit-to-route is paused so panning is not undone. */
  adjusting?: boolean;
  focusPoint?: { lat: number; lng: number } | null;
  onMapCenter?: (point: { lat: number; lng: number }) => void;
  selectedStopId?: string | null;
  onSelectStop?: (clientId: string) => void;
};

const DEFAULT_CENTER = DEFAULT_MAP_CENTER;

export function GoogleRouteMap({
  draft,
  pickMode,
  onMapPick,
  editable = true,
  onHomeMove,
  onDestinationMove,
  onStopMove,
  showTraffic = true,
  adjusting = false,
  focusPoint = null,
  onMapCenter,
  selectedStopId = null,
  onSelectStop,
}: RouteMapProps) {
  const center = useMemo(() => {
    if (draft.home) return { lat: draft.home.lat, lng: draft.home.lng };
    if (draft.destination) {
      return { lat: draft.destination.lat, lng: draft.destination.lng };
    }
    return DEFAULT_CENTER;
  }, [draft.home, draft.destination]);

  return (
    <Map
      className="h-full w-full"
      defaultCenter={center}
      defaultZoom={12}
      gestureHandling="greedy"
      disableDefaultUI
      clickableIcons={false}
      onClick={(e: MapMouseEvent) => {
        if (!pickMode || !e.detail.latLng) return;
        onMapPick(e.detail.latLng);
      }}
    >
      <TrafficLayer enabled={showTraffic} />
      <ZoneOverlay draft={draft} />
      <DirectionsLayer draft={draft} />
      <MapCamera adjusting={adjusting} focusPoint={focusPoint} onMapCenter={onMapCenter} />
      <MarkersLayer
        draft={draft}
        editable={editable && !pickMode && !adjusting}
        adjusting={adjusting}
        selectedStopId={selectedStopId}
        onSelectStop={onSelectStop}
        onHomeMove={onHomeMove}
        onDestinationMove={onDestinationMove}
        onStopMove={onStopMove}
      />
      <MapControls />
    </Map>
  );
}

function ZoneOverlay({ draft }: { draft: RouteDraft }) {
  const zones = useMemo(() => {
    const drawn = draft.home && draft.destination
      ? resolveRoutePath(draft.encodedPolyline, [
          draft.home,
          ...draft.stops,
          draft.destination,
        ]).path
      : [];
    return zonesForPoints(drawn);
  }, [draft.home, draft.destination, draft.stops, draft.encodedPolyline]);
  return <GoogleZoneLayer zones={zones} />;
}

function TrafficLayer({ enabled }: { enabled: boolean }) {
  const map = useMap();

  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps || !enabled) return;
    const layer = new maps.TrafficLayer();
    layer.setMap(map);
    return () => layer.setMap(null);
  }, [map, enabled]);

  return null;
}

function MapCamera({
  adjusting,
  focusPoint,
  onMapCenter,
}: {
  adjusting: boolean;
  focusPoint: { lat: number; lng: number } | null;
  onMapCenter?: (point: { lat: number; lng: number }) => void;
}) {
  const map = useMap();
  const focusKey = focusPoint ? `${focusPoint.lat.toFixed(5)},${focusPoint.lng.toFixed(5)}` : "";
  const onCenterRef = useRef(onMapCenter);
  useEffect(() => {
    onCenterRef.current = onMapCenter;
  }, [onMapCenter]);

  useEffect(() => {
    if (!map || !focusPoint) return;
    map.panTo(focusPoint);
    const zoom = map.getZoom() ?? 14;
    if (zoom < 16) map.setZoom(16);
  }, [map, focusKey, focusPoint]);

  useEffect(() => {
    if (!map || !adjusting) return;
    const report = () => {
      const center = map.getCenter();
      if (!center) return;
      onCenterRef.current?.({ lat: center.lat(), lng: center.lng() });
    };
    report();
    const listener = map.addListener("idle", report);
    return () => listener.remove();
  }, [map, adjusting]);

  return null;
}

function MarkersLayer({
  draft,
  editable,
  adjusting,
  selectedStopId,
  onSelectStop,
  onHomeMove,
  onDestinationMove,
  onStopMove,
}: {
  draft: RouteDraft;
  editable: boolean;
  adjusting: boolean;
  selectedStopId: string | null;
  onSelectStop?: (clientId: string) => void;
  onHomeMove?: (place: PlacePoint) => void;
  onDestinationMove?: (place: PlacePoint) => void;
  onStopMove?: (clientId: string, place: PlacePoint) => void;
}) {
  const map = useMap();
  const fitKey = useRef("");

  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps) return;
    const markers: google.maps.Marker[] = [];
    const circles: google.maps.Circle[] = [];
    const listeners: google.maps.MapsEventListener[] = [];

    function addMarker(
      place: PlacePoint,
      label: string,
      color: string,
      emphasized: boolean,
      onDragEnd?: (lat: number, lng: number) => void,
      onClick?: () => void,
    ) {
      const marker = new maps!.Marker({
        map,
        position: { lat: place.lat, lng: place.lng },
        draggable: Boolean(editable && onDragEnd),
        label: {
          text: label,
          color: "#fff",
          fontWeight: "700",
          fontSize: "11px",
        },
        icon: {
          path: maps!.SymbolPath.CIRCLE,
          scale: emphasized ? 18 : 14,
          fillColor: color,
          fillOpacity: 1,
          strokeColor: "#fff",
          strokeWeight: 2,
        },
      });
      const circle = new maps!.Circle({
        map,
        center: { lat: place.lat, lng: place.lng },
        radius: place.radiusMeters,
        fillColor: color,
        fillOpacity: 0.12,
        strokeColor: color,
        strokeOpacity: 0.45,
        strokeWeight: 1,
      });
      if (onDragEnd) {
        listeners.push(
          marker.addListener("drag", () => {
            const p = marker.getPosition();
            if (p) circle.setCenter(p);
          }),
        );
        listeners.push(
          marker.addListener("dragend", () => {
            const p = marker.getPosition();
            if (!p) return;
            onDragEnd(p.lat(), p.lng());
          }),
        );
      }
      if (onClick) {
        listeners.push(
          marker.addListener("click", () => {
            onClick();
          }),
        );
      }
      markers.push(marker);
      circles.push(circle);
    }

    if (draft.home) {
      addMarker(draft.home, "H", "#0F5C4C", false, (lat, lng) =>
        onHomeMove?.({
          ...draft.home!,
          lat,
          lng,
          address: draft.home!.address,
        }),
      );
    }
    draft.stops.forEach((stop, i) => {
      const pickupIndex = draft.stops
        .slice(0, i + 1)
        .filter((s) => s.kind === "pickup").length;
      addMarker(
        stop,
        stop.kind === "pickup" ? String(pickupIndex) : "D",
        stop.kind === "pickup" ? "#C45C26" : "#3B6B9A",
        stop.clientId === selectedStopId,
        (lat, lng) =>
          onStopMove?.(stop.clientId, {
            ...stop,
            lat,
            lng,
          }),
        () => onSelectStop?.(stop.clientId),
      );
    });
    if (draft.destination) {
      addMarker(draft.destination, "W", "#0F5C4C", false, (lat, lng) =>
        onDestinationMove?.({
          ...draft.destination!,
          lat,
          lng,
        }),
      );
    }

    const key = [
      draft.home?.lat,
      draft.home?.lng,
      draft.destination?.lat,
      draft.destination?.lng,
      draft.stops.map((s) => `${s.lat},${s.lng}`).join("|"),
    ].join(":");
    if (!adjusting && key !== fitKey.current) {
      fitKey.current = key;
      const bounds = new maps.LatLngBounds();
      let has = false;
      if (draft.home) {
        bounds.extend(draft.home);
        has = true;
      }
      if (draft.destination) {
        bounds.extend(draft.destination);
        has = true;
      }
      draft.stops.forEach((s) => {
        bounds.extend(s);
        has = true;
      });
      if (has) map.fitBounds(bounds, 72);
    }

    return () => {
      listeners.forEach((l) => l.remove());
      markers.forEach((m) => m.setMap(null));
      circles.forEach((c) => c.setMap(null));
    };
  }, [
    map,
    draft.home,
    draft.destination,
    draft.stops,
    editable,
    adjusting,
    selectedStopId,
    onSelectStop,
    onHomeMove,
    onDestinationMove,
    onStopMove,
  ]);

  return null;
}

function DirectionsLayer({ draft }: { draft: RouteDraft }) {
  const map = useMap();

  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps || !draft.home || !draft.destination) return;

    const fallback = [
      { lat: draft.home.lat, lng: draft.home.lng },
      ...draft.stops.map((s) => ({ lat: s.lat, lng: s.lng })),
      { lat: draft.destination.lat, lng: draft.destination.lng },
    ];
    const drawn = resolveRoutePath(draft.encodedPolyline, fallback);
    const dashed = !drawn.road || draft.routeApproximate === true;
    const poly = new maps.Polyline({
      map,
      path: drawn.path,
      strokeColor: "#0F5C4C",
      strokeWeight: 5,
      strokeOpacity: dashed ? 0 : 0.9,
      icons: dashed
        ? [
            {
              icon: {
                path: "M 0,-1 0,1",
                strokeOpacity: 1,
                scale: 3,
                strokeColor: "#0F5C4C",
              },
              offset: "0",
              repeat: "14px",
            },
          ]
        : undefined,
    });

    return () => {
      poly.setMap(null);
    };
  }, [map, draft.home, draft.destination, draft.stops, draft.encodedPolyline, draft.routeApproximate]);

  return null;
}
