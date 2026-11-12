"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { RouteMapProps } from "@/features/map/google/google-route-map";
import { MaplibreCanvas, useMaplibre } from "@/features/map/maplibre/maplibre-canvas";
import { MaplibreControls } from "@/features/map/maplibre/maplibre-controls";
import { zonesForPoints } from "@/features/map/hex-cell";
import {
  FitBounds,
  LineLayer,
  PinMarker,
  RadiusCircle,
  ZoneLayer,
} from "@/features/map/maplibre/maplibre-layers";
import { resolveRoutePath } from "@/features/map/polyline";
import { DEFAULT_MAP_CENTER, type LatLng } from "@/features/map/types";
import type { PlacePoint } from "@/features/routes/types";

/**
 * MapLibre route planner map. Same contract as `GoogleRouteMap`:
 * draggable H / numbered pickup / D / W markers with radius circles,
 * tap-to-pick, and the draft's road polyline when the routing API has one.
 * `showTraffic` is ignored: no traffic layer.
 */
export function MaplibreRouteMap({
  draft,
  pickMode,
  onMapPick,
  editable = true,
  onHomeMove,
  onDestinationMove,
  onStopMove,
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
    return DEFAULT_MAP_CENTER;
  }, [draft.home, draft.destination]);

  const canDrag = editable && !pickMode && !adjusting;

  const drawn = useMemo(() => {
    if (!draft.home || !draft.destination) return null;
    const fallback = [
      { lat: draft.home.lat, lng: draft.home.lng },
      ...draft.stops.map((s) => ({ lat: s.lat, lng: s.lng })),
      { lat: draft.destination.lat, lng: draft.destination.lng },
    ];
    return resolveRoutePath(draft.encodedPolyline, fallback);
  }, [draft.home, draft.destination, draft.stops, draft.encodedPolyline]);

  const dashed = drawn != null && (!drawn.road || draft.routeApproximate === true);

  const zones = useMemo(() => {
    const points: LatLng[] = [];
    if (drawn?.path.length) points.push(...drawn.path);
    else {
      if (draft.home) points.push(draft.home);
      draft.stops.forEach((stop) => points.push(stop));
      if (draft.destination) points.push(draft.destination);
    }
    return zonesForPoints(points);
  }, [drawn, draft.home, draft.destination, draft.stops]);

  const fitPoints = useMemo(() => {
    const pts: LatLng[] = [];
    if (draft.home) pts.push(draft.home);
    if (draft.destination) pts.push(draft.destination);
    draft.stops.forEach((s) => pts.push(s));
    return pts;
  }, [draft.home, draft.destination, draft.stops]);

  return (
    <MaplibreCanvas
      className="h-full w-full"
      defaultCenter={center}
      defaultGoogleZoom={12}
      onClick={(point) => {
        if (!pickMode) return;
        onMapPick(point);
      }}
    >
      <ZoneLayer zones={zones} />
      {drawn ? (
        <LineLayer path={drawn.path} color="#0F5C4C" width={5} opacity={0.9} dashed={dashed} />
      ) : null}

      {draft.home ? (
        <StopPin
          place={draft.home}
          label="H"
          color="#0F5C4C"
          title="Home"
          draggable={canDrag}
          onMove={(p) =>
            onHomeMove?.({ ...draft.home!, ...p, address: draft.home!.address })
          }
        />
      ) : null}

      {draft.stops.map((stop, i) => {
        const pickupIndex = draft.stops
          .slice(0, i + 1)
          .filter((s) => s.kind === "pickup").length;
        const isPickup = stop.kind === "pickup";
        return (
          <StopPin
            key={stop.clientId}
            place={stop}
            label={isPickup ? String(pickupIndex) : "D"}
            color={isPickup ? "#C45C26" : "#3B6B9A"}
            title={isPickup ? `Pickup ${pickupIndex}` : "Drop-off"}
            draggable={canDrag}
            emphasized={stop.clientId === selectedStopId}
            onSelect={() => onSelectStop?.(stop.clientId)}
            onMove={(p) => onStopMove?.(stop.clientId, { ...stop, ...p })}
          />
        );
      })}

      {draft.destination ? (
        <StopPin
          place={draft.destination}
          label="W"
          color="#0F5C4C"
          title="Destination"
          draggable={canDrag}
          onMove={(p) => onDestinationMove?.({ ...draft.destination!, ...p })}
        />
      ) : null}

      {adjusting ? null : <FitBounds points={fitPoints} padding={72} />}
      <MapCamera adjusting={adjusting} focusPoint={focusPoint} onMapCenter={onMapCenter} />
      <MaplibreControls />
    </MaplibreCanvas>
  );
}

/** Marker + radius circle; the circle follows the marker while dragging. */
function MapCamera({
  adjusting,
  focusPoint,
  onMapCenter,
}: {
  adjusting: boolean;
  focusPoint: LatLng | null;
  onMapCenter?: (point: LatLng) => void;
}) {
  const ctx = useMaplibre();
  const focusKey = focusPoint ? `${focusPoint.lat.toFixed(5)},${focusPoint.lng.toFixed(5)}` : "";
  const focusRef = useRef(focusPoint);
  const onCenterRef = useRef(onMapCenter);
  useEffect(() => {
    focusRef.current = focusPoint;
    onCenterRef.current = onMapCenter;
  });

  useEffect(() => {
    const point = focusRef.current;
    if (!ctx || !point) return;
    ctx.map.easeTo({
      center: [point.lng, point.lat],
      zoom: Math.max(ctx.map.getZoom(), 15),
      duration: 300,
    });
  }, [ctx, focusKey]);

  useEffect(() => {
    if (!ctx || !adjusting) return;
    const report = () => {
      const center = ctx.map.getCenter();
      onCenterRef.current?.({ lat: center.lat, lng: center.lng });
    };
    report();
    ctx.map.on("moveend", report);
    return () => {
      ctx.map.off("moveend", report);
    };
  }, [ctx, adjusting]);

  return null;
}

function StopPin({
  place,
  label,
  color,
  title,
  draggable,
  emphasized = false,
  onSelect,
  onMove,
}: {
  place: PlacePoint;
  label: string;
  color: string;
  title: string;
  draggable: boolean;
  emphasized?: boolean;
  onSelect?: () => void;
  onMove: (point: LatLng) => void;
}) {
  const [dragAt, setDragAt] = useState<LatLng | null>(null);
  const position = useMemo(
    () => ({ lat: place.lat, lng: place.lng }),
    [place.lat, place.lng],
  );
  const circleCenter = dragAt ?? position;

  return (
    <>
      <RadiusCircle
        center={circleCenter}
        radiusMeters={place.radiusMeters}
        color={color}
      />
      <PinMarker
        position={position}
        label={label}
        title={title}
        color={color}
        scale={emphasized ? 18 : 14}
        draggable={draggable}
        onClick={onSelect}
        onDrag={setDragAt}
        onDragEnd={(p) => {
          setDragAt(null);
          onMove(p);
        }}
      />
    </>
  );
}
