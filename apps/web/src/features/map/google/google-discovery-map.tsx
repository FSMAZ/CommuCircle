"use client";

import { Map, useMap } from "@vis.gl/react-google-maps";
import { useEffect, useMemo } from "react";

import { matchJourney } from "@/features/discovery/match-journey";
import { GoogleZoneLayer } from "@/features/map/google/google-zone-layer";
import { zonesForPoints } from "@/features/map/hex-cell";
import type { DiscoveryMatch, DiscoveryPlace } from "@/features/discovery/types";
import { getMaps } from "@/features/map/google/google-maps";
import { MapControls } from "@/features/map/google/map-controls";

type DiscoveryMapProps = {
  home: DiscoveryPlace | null;
  destination: DiscoveryPlace | null;
  matches: DiscoveryMatch[];
  selectedId: string | null;
  onSelectMatch: (id: string) => void;
};

const DEFAULT_CENTER = { lat: 24.8607, lng: 67.0011 };

export function GoogleDiscoveryMap({
  home,
  destination,
  matches,
  selectedId,
  onSelectMatch,
}: DiscoveryMapProps) {
  const center = useMemo(() => {
    if (home) return { lat: home.lat, lng: home.lng };
    if (destination) return { lat: destination.lat, lng: destination.lng };
    return DEFAULT_CENTER;
  }, [home, destination]);

  const selected = matches.find((m) => m.id === selectedId) ?? null;
  const zones = useMemo(() => {
    const points: Array<{ lat: number; lng: number }> = [];
    if (home) points.push(home);
    if (destination) points.push(destination);
    if (selected) {
      points.push(...(matchJourney(selected).fullPath ?? selected.stops ?? []));
    }
    return zonesForPoints(points);
  }, [home, destination, selected]);

  return (
    <Map
      className="h-full w-full"
      defaultCenter={center}
      defaultZoom={13}
      gestureHandling="greedy"
      disableDefaultUI
      clickableIcons={false}
    >
      <TrafficLayer />
      <GoogleZoneLayer zones={zones} />
      <DiscoveryMarkers
        home={home}
        destination={destination}
        matches={matches}
        selectedId={selectedId}
        onSelectMatch={onSelectMatch}
      />
      <WalkAndDriveLayer home={home} selected={selected} />
      <MapControls className="absolute bottom-3 right-3 z-20" />
    </Map>
  );
}

function TrafficLayer() {
  const map = useMap();
  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps) return;
    const layer = new maps.TrafficLayer();
    layer.setMap(map);
    return () => layer.setMap(null);
  }, [map]);
  return null;
}

function DiscoveryMarkers({
  home,
  destination,
  matches,
  selectedId,
  onSelectMatch,
}: DiscoveryMapProps) {
  const map = useMap();

  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps) return;
    const markers: google.maps.Marker[] = [];
    const listeners: google.maps.MapsEventListener[] = [];

    function pin(
      pos: { lat: number; lng: number },
      label: string,
      color: string,
      scale = 12,
      onClick?: () => void,
    ) {
      const marker = new maps!.Marker({
        map,
        position: pos,
        label: {
          text: label,
          color: "#fff",
          fontWeight: "700",
          fontSize: "10px",
        },
        icon: {
          path: maps!.SymbolPath.CIRCLE,
          scale,
          fillColor: color,
          fillOpacity: 1,
          strokeColor: "#fff",
          strokeWeight: 2,
        },
        zIndex: onClick ? 10 : 5,
      });
      if (onClick) listeners.push(marker.addListener("click", onClick));
      markers.push(marker);
    }

    if (home) pin(home, "You", "#1D4ED8", 11);
    if (destination) pin(destination, "To", "#0F5C4C", 11);

    const selected = matches.find((m) => m.id === selectedId) ?? null;
    const preview = selected?.routePreview;
    if (preview?.homeLat != null && preview.homeLng != null) {
      pin({ lat: preview.homeLat, lng: preview.homeLng }, "S", "#6B7280", 9);
    }
    if (preview?.destLat != null && preview.destLng != null) {
      pin({ lat: preview.destLat, lng: preview.destLng }, "E", "#6B7280", 9);
    }
    for (const stop of selected?.stops ?? []) {
      pin(
        stop,
        stop.kind === "dropoff" ? "D" : "P",
        "#0F5C4C",
        8,
      );
    }

    matches.forEach((m, i) => {
      const isSelected = m.id === selectedId;
      pin(
        { lat: m.stopLat, lng: m.stopLng },
        String(i + 1),
        isSelected ? "#C45C26" : "#0F5C4C",
        isSelected ? 15 : 12,
        () => onSelectMatch(m.id),
      );
    });

    const bounds = new maps.LatLngBounds();
    let has = false;
    const extend = (point: { lat: number; lng: number }) => {
      bounds.extend(point);
      has = true;
    };
    if (home) extend(home);
    if (destination) extend(destination);
    const journey = selected ? matchJourney(selected) : null;
    if (journey?.fullPath) journey.fullPath.forEach(extend);
    else if (selected) {
      extend({ lat: selected.stopLat, lng: selected.stopLng });
      (selected.stops ?? []).forEach(extend);
    } else {
      matches.forEach((m) => extend({ lat: m.stopLat, lng: m.stopLng }));
    }
    if (has) map.fitBounds(bounds, 64);

    return () => {
      listeners.forEach((l) => l.remove());
      markers.forEach((m) => m.setMap(null));
    };
  }, [map, home, destination, matches, selectedId, onSelectMatch]);

  return null;
}

function WalkAndDriveLayer({
  home,
  selected,
}: {
  home: DiscoveryPlace | null;
  selected: DiscoveryMatch | null;
}) {
  const map = useMap();

  useEffect(() => {
    const maps = getMaps();
    if (!map || !maps || !home || !selected) return;

    const polys: google.maps.Polyline[] = [];

    // Straight / encoded paths only: no Directions API (billing).
    polys.push(
      new maps.Polyline({
        map,
        path: [
          { lat: home.lat, lng: home.lng },
          { lat: selected.stopLat, lng: selected.stopLng },
        ],
        strokeOpacity: 0,
        icons: [
          {
            icon: {
              path: "M 0,-1 0,1",
              strokeOpacity: 1,
              scale: 3,
              strokeColor: "#1D4ED8",
            },
            offset: "0",
            repeat: "11px",
          },
        ],
      }),
    );

    const journey = matchJourney(selected);
    if (journey.fullPath) {
      polys.push(
        new maps.Polyline({
          map,
          path: journey.fullPath,
          strokeColor: "#0F5C4C",
          strokeOpacity: journey.road ? 0.28 : 0,
          strokeWeight: 4,
          icons: journey.road
            ? undefined
            : [
                {
                  icon: {
                    path: "M 0,-1 0,1",
                    strokeOpacity: 0.45,
                    scale: 3,
                    strokeColor: "#0F5C4C",
                  },
                  offset: "0",
                  repeat: "12px",
                },
              ],
        }),
      );
    }
    if (journey.segmentPath) {
      polys.push(
        new maps.Polyline({
          map,
          path: journey.segmentPath,
          strokeColor: "#C45C26",
          strokeOpacity: journey.road ? 0.95 : 0,
          strokeWeight: 6,
          icons: journey.road
            ? undefined
            : [
                {
                  icon: {
                    path: "M 0,-1 0,1",
                    strokeOpacity: 0.9,
                    scale: 4,
                    strokeColor: "#C45C26",
                  },
                  offset: "0",
                  repeat: "14px",
                },
              ],
        }),
      );
    }

    return () => {
      polys.forEach((p) => p.setMap(null));
    };
  }, [map, home, selected]);

  return null;
}
