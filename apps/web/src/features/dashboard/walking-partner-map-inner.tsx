"use client";

import L from "leaflet";
import { Circle, MapContainer, Marker, Polyline, useMap } from "react-leaflet";
import { useEffect, useMemo } from "react";

import type { WalkingPartnerMapPanelProps } from "@/features/dashboard/walking-partner-map";
import {
  loadWalkingPrefs,
  matchWalkingPartners,
  walkRadiusMeters,
  type WalkingPartnerCandidate,
} from "@/features/dashboard/walking-partner-logic";
import { ProfessionalBasemapLayers } from "@/features/routes/map/professional-basemap-layers";
import {
  DEFAULT_MAP_CENTER,
  LEAFLET_MAP_OPTIONS,
  MAP_THEME,
  mapDotIcon,
  mapEndpointIcon,
  roadRouteStyle,
} from "@/features/routes/map/leaflet-map-shared";
import { MapInvalidateSize } from "@/features/routes/map/leaflet-map-utils";

import "leaflet/dist/leaflet.css";
import "@/features/routes/map/route-map.css";

type Props = WalkingPartnerMapPanelProps & {
  meetPoint: { lat: number; lng: number; label: string } | null;
};

function FitWalkCorridor({
  points,
}: {
  points: Array<[number, number]>;
}) {
  const map = useMap();
  useEffect(() => {
    if (points.length < 2) return;
    map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 14 });
  }, [map, points]);
  return null;
}

function partnerDot(category: WalkingPartnerCandidate["category"]) {
  const color =
    category === "perfect"
      ? MAP_THEME.home
      : category === "strong"
        ? MAP_THEME.partner
        : "#94a3b8";
  return mapDotIcon(color, 10, true);
}

export function WalkingPartnerMapInner({ home, work, meetPoint }: Props) {
  const prefs = loadWalkingPrefs();
  const radiusM = walkRadiusMeters(prefs.maxWalkMinutes);

  const center = home
    ? ([home.lat, home.lng] as [number, number])
    : work
      ? ([work.lat, work.lng] as [number, number])
      : DEFAULT_MAP_CENTER;

  const line = useMemo(() => {
    const pts: Array<[number, number]> = [];
    if (home) pts.push([home.lat, home.lng]);
    if (meetPoint) pts.push([meetPoint.lat, meetPoint.lng]);
    if (work) pts.push([work.lat, work.lng]);
    return pts;
  }, [home, work, meetPoint]);

  const partners = useMemo(() => {
    if (!home || !work) return [];
    return matchWalkingPartners({
      homeArea: home.label,
      workArea: work.label,
      home: { lat: home.lat, lng: home.lng },
      work: { lat: work.lat, lng: work.lng },
      schedules: [],
      prefs,
    });
  }, [home, work, prefs.maxWalkMinutes, prefs.pace, prefs.windows]);

  const styles = roadRouteStyle();
  const fitPoints = line.length >= 2 ? line : [center];

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={center}
        zoom={13}
        className="cc-route-map h-full w-full"
        {...LEAFLET_MAP_OPTIONS}
      >
        <ProfessionalBasemapLayers />
        <MapInvalidateSize />
        <FitWalkCorridor points={fitPoints} />

        {meetPoint ? (
          <Circle
            center={[meetPoint.lat, meetPoint.lng]}
            radius={radiusM}
            pathOptions={{ className: "cc-walk-radius" }}
          />
        ) : null}

        {line.length > 1 ? (
          <>
            <Polyline positions={line} pathOptions={styles.casing} />
            <Polyline
              positions={line}
              pathOptions={{
                ...styles.line,
                dashArray: "10 8",
                opacity: 0.75,
              }}
            />
          </>
        ) : null}

        {home ? (
          <Marker position={[home.lat, home.lng]} icon={mapEndpointIcon("start")} />
        ) : null}

        {meetPoint ? (
          <Marker
            position={[meetPoint.lat, meetPoint.lng]}
            icon={mapDotIcon(MAP_THEME.meet, 14, true)}
          />
        ) : null}

        {work ? (
          <Marker position={[work.lat, work.lng]} icon={mapEndpointIcon("end")} />
        ) : null}

        {partners.map((p) => (
          <Marker
            key={p.id}
            position={[p.lat, p.lng]}
            icon={partnerDot(p.category)}
          />
        ))}
      </MapContainer>

      <div className="pointer-events-none absolute bottom-3 left-3 z-[500] flex flex-col gap-1.5 rounded-[12px] bg-white/92 px-3 py-2 text-[10px] font-semibold shadow-md backdrop-blur-sm">
        <span className="flex items-center gap-1.5 text-[var(--color-fg-muted)]">
          <span
            className="inline-block size-2.5 rounded-full border-2 border-white shadow"
            style={{ background: MAP_THEME.home }}
          />
          Home / Work
        </span>
        <span className="flex items-center gap-1.5 text-[var(--color-fg-muted)]">
          <span
            className="inline-block size-2.5 rounded-full border-2 border-white shadow"
            style={{ background: MAP_THEME.meet }}
          />
          Meet point
        </span>
        <span className="flex items-center gap-1.5 text-[var(--color-fg-muted)]">
          <span
            className="inline-block size-2.5 rounded-full border-2 border-white shadow"
            style={{ background: MAP_THEME.partner }}
          />
          Walk partner
        </span>
        <span className="text-[9px] font-medium text-[var(--color-fg-muted)]">
          {radiusM}m walk radius · {prefs.maxWalkMinutes} min max
        </span>
      </div>
    </div>
  );
}
