"use client";

import L from "leaflet";
import { MapContainer, Marker, Polyline, Tooltip, useMap } from "react-leaflet";
import { useEffect, useMemo } from "react";

import { ProfessionalBasemapLayers } from "@/features/routes/map/professional-basemap-layers";
import {
  LEAFLET_MAP_OPTIONS,
  MAP_THEME,
  leafletPinIcon,
  mapEndpointIcon,
  roadRouteStyle,
} from "@/features/routes/map/leaflet-map-shared";
import { decodePolylineToLatLng } from "@/features/routes/polyline";
import type { SharedRoute } from "@/features/routes/share-route-link";

import "leaflet/dist/leaflet.css";
import "@/features/routes/map/route-map.css";

function FitJourney({ points }: { points: Array<[number, number]> }) {
  const map = useMap();
  const key = points.map((point) => point.join(",")).join("|");
  useEffect(() => {
    if (points.length === 0) return;
    // Layout can settle after the panel mounts — invalidate before fitting.
    map.invalidateSize();
    if (points.length === 1) {
      map.setView(points[0]!, 14);
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 15 });
  }, [map, key, points]);
  return null;
}

export function SharedRouteMap({
  route,
  roadLine,
}: {
  route: SharedRoute;
  roadLine: Array<[number, number]> | null;
}) {
  const stops = route.stops;
  const markerPoints = useMemo(() => {
    const points: Array<[number, number]> = [[route.start.lat, route.start.lng]];
    for (const stop of stops) points.push([stop.lat, stop.lng]);
    points.push([route.end.lat, route.end.lng]);
    return points;
  }, [route.start, route.end, stops]);

  const line = useMemo(() => {
    if (roadLine && roadLine.length >= 2) return roadLine;
    if (route.polyline) {
      const decoded = decodePolylineToLatLng(route.polyline);
      if (decoded.length >= 2) return decoded;
    }
    return markerPoints;
  }, [roadLine, route.polyline, markerPoints]);

  const styles = roadRouteStyle();
  const fitPoints = line.length >= 2 ? line : markerPoints;

  return (
    <MapContainer
      center={[route.start.lat, route.start.lng]}
      zoom={12}
      scrollWheelZoom
      className="cc-route-map h-full w-full"
      {...LEAFLET_MAP_OPTIONS}
      minZoom={9}
      maxBounds={undefined}
    >
      <ProfessionalBasemapLayers />
      <FitJourney points={fitPoints} />
      <Polyline positions={line} pathOptions={styles.casing} />
      <Polyline positions={line} pathOptions={styles.line} />
      <Marker position={[route.start.lat, route.start.lng]} icon={mapEndpointIcon("start")}>
        <Tooltip direction="top" offset={[0, -8]}>
          Start · {route.start.label}
        </Tooltip>
      </Marker>
      {stops.map((stop, index) => (
        <Marker
          key={`${stop.lat},${stop.lng},${index}`}
          position={[stop.lat, stop.lng]}
          icon={leafletPinIcon(MAP_THEME.stop, String(index + 1))}
        >
          <Tooltip direction="top" offset={[0, -12]}>
            {stop.label}
          </Tooltip>
        </Marker>
      ))}
      <Marker position={[route.end.lat, route.end.lng]} icon={mapEndpointIcon("end")}>
        <Tooltip direction="top" offset={[0, -8]}>
          Destination · {route.end.label}
        </Tooltip>
      </Marker>
    </MapContainer>
  );
}
