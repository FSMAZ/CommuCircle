"use client";

import { Map, useMap, type MapMouseEvent } from "@vis.gl/react-google-maps";
import { useEffect, useMemo, useRef } from "react";

import { getMaps } from "@/features/routes/map/google-maps";
import { MapControls } from "@/features/routes/map/map-controls";
import type { PlacePoint, RouteDraft } from "@/features/routes/types";

export type RouteGeometry = {
  encodedPolyline: string | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
  durationInTrafficSeconds?: number | null;
};

type RouteMapProps = {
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
};

const DEFAULT_CENTER = { lat: 24.8607, lng: 67.0011 };

export function RouteMap({
  draft,
  onGeometry,
  pickMode,
  onMapPick,
  editable = true,
  onHomeMove,
  onDestinationMove,
  onStopMove,
  showTraffic = true,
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
      <DirectionsLayer draft={draft} onGeometry={onGeometry} />
      <MarkersLayer
        draft={draft}
        editable={editable && !pickMode}
        onHomeMove={onHomeMove}
        onDestinationMove={onDestinationMove}
        onStopMove={onStopMove}
      />
      <MapControls />
    </Map>
  );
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

function MarkersLayer({
  draft,
  editable,
  onHomeMove,
  onDestinationMove,
  onStopMove,
}: {
  draft: RouteDraft;
  editable: boolean;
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
      onDragEnd?: (lat: number, lng: number) => void,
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
          scale: 14,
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
      markers.push(marker);
      circles.push(circle);
    }

    if (draft.home) {
      addMarker(draft.home, "H", "#0F5C4C", (lat, lng) =>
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
        (lat, lng) =>
          onStopMove?.(stop.clientId, {
            ...stop,
            lat,
            lng,
          }),
      );
    });
    if (draft.destination) {
      addMarker(draft.destination, "W", "#0F5C4C", (lat, lng) =>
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
    if (key !== fitKey.current) {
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
    onHomeMove,
    onDestinationMove,
    onStopMove,
  ]);

  return null;
}

function DirectionsLayer({
  draft,
  onGeometry,
}: {
  draft: RouteDraft;
  onGeometry: RouteMapProps["onGeometry"];
}) {
  const map = useMap();

  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps || !draft.home || !draft.destination) {
      onGeometry({
        encodedPolyline: null,
        distanceMeters: null,
        durationSeconds: null,
        durationInTrafficSeconds: null,
      });
      return;
    }

    // Polyline-only path (no Directions API: avoids billing/console errors).
    const path = [
      { lat: draft.home.lat, lng: draft.home.lng },
      ...draft.stops.map((s) => ({ lat: s.lat, lng: s.lng })),
      { lat: draft.destination.lat, lng: draft.destination.lng },
    ];
    const poly = new maps.Polyline({
      map,
      path,
      strokeColor: "#0F5C4C",
      strokeWeight: 5,
      strokeOpacity: 0.9,
    });
    const encoded =
      maps.geometry?.encoding != null
        ? maps.geometry.encoding.encodePath(path)
        : null;
    onGeometry({
      encodedPolyline: encoded,
      distanceMeters: null,
      durationSeconds: null,
      durationInTrafficSeconds: null,
    });

    return () => {
      poly.setMap(null);
    };
  }, [map, draft.home, draft.destination, draft.stops, onGeometry]);

  return null;
}
