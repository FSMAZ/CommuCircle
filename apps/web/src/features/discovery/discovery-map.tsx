"use client";

import { Map, useMap } from "@vis.gl/react-google-maps";
import { useEffect, useMemo } from "react";

import type { DiscoveryMatch, DiscoveryPlace } from "@/features/discovery/types";
import { getMaps } from "@/features/routes/map/google-maps";
import { MapControls } from "@/features/routes/map/map-controls";

type DiscoveryMapProps = {
  home: DiscoveryPlace | null;
  destination: DiscoveryPlace | null;
  matches: DiscoveryMatch[];
  selectedId: string | null;
  onSelectMatch: (id: string) => void;
};

const DEFAULT_CENTER = { lat: 24.8607, lng: 67.0011 };

export function DiscoveryMap({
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
      <DiscoveryMarkers
        home={home}
        destination={destination}
        matches={matches}
        selectedId={selectedId}
        onSelectMatch={onSelectMatch}
      />
      <WalkAndDriveLayer
        home={home}
        destination={destination}
        selected={selected}
      />
      <MapControls className="absolute bottom-40 right-3 z-20" />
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

    matches.forEach((m, i) => {
      const selected = m.id === selectedId;
      pin(
        { lat: m.stopLat, lng: m.stopLng },
        String(i + 1),
        selected ? "#C45C26" : "#0F5C4C",
        selected ? 15 : 12,
        () => onSelectMatch(m.id),
      );
    });

    const bounds = new maps.LatLngBounds();
    let has = false;
    if (home) {
      bounds.extend(home);
      has = true;
    }
    if (destination) {
      bounds.extend(destination);
      has = true;
    }
    matches.forEach((m) => {
      bounds.extend({ lat: m.stopLat, lng: m.stopLng });
      has = true;
    });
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
  destination,
  selected,
}: {
  home: DiscoveryPlace | null;
  destination: DiscoveryPlace | null;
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

    const driveDest = destination ?? {
      lat: selected.routePreview.destLat ?? selected.stopLat,
      lng: selected.routePreview.destLng ?? selected.stopLng,
    };

    if (
      selected.routePreview.encodedPolyline &&
      maps.geometry?.encoding
    ) {
      try {
        polys.push(
          new maps.Polyline({
            map,
            path: maps.geometry.encoding.decodePath(
              selected.routePreview.encodedPolyline,
            ),
            strokeColor: "#0F5C4C",
            strokeOpacity: 0.55,
            strokeWeight: 4,
          }),
        );
      } catch {
        polys.push(
          new maps.Polyline({
            map,
            path: [
              { lat: selected.stopLat, lng: selected.stopLng },
              { lat: driveDest.lat, lng: driveDest.lng },
            ],
            strokeColor: "#0F5C4C",
            strokeOpacity: 0.55,
            strokeWeight: 4,
          }),
        );
      }
    } else {
      polys.push(
        new maps.Polyline({
          map,
          path: [
            { lat: selected.stopLat, lng: selected.stopLng },
            { lat: driveDest.lat, lng: driveDest.lng },
          ],
          strokeColor: "#0F5C4C",
          strokeOpacity: 0.55,
          strokeWeight: 4,
        }),
      );
    }

    return () => {
      polys.forEach((p) => p.setMap(null));
    };
  }, [map, home, destination, selected]);

  return null;
}
