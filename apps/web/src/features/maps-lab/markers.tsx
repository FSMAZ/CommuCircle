"use client";

import {
  Marker as MlMarker,
  type Map as MapLibreMap,
  type Marker,
} from "maplibre-gl";
import { useEffect, useRef } from "react";

import type { MapPlace } from "./types";

function makePin(opts: {
  kind: "pickup" | "destination" | "stop";
  label?: string;
}) {
  const el = document.createElement("div");
  el.className = "cc-pin cc-pin-drop";
  const pin = document.createElement("div");
  if (opts.kind === "stop") {
    pin.className = "cc-gpin-stop";
    pin.textContent = opts.label ?? "";
  } else if (opts.kind === "destination") {
    pin.className = "cc-gpin-dest";
    pin.appendChild(document.createElement("span"));
  } else {
    pin.className = "cc-gpin-start";
    pin.appendChild(document.createElement("span"));
  }
  el.appendChild(pin);
  return el;
}

type MarkersProps = {
  map: MapLibreMap | null;
  pickup: MapPlace | null;
  destination: MapPlace | null;
  stops: MapPlace[];
  onPickupDrag?: (lat: number, lng: number) => void;
  onDestinationDrag?: (lat: number, lng: number) => void;
  onStopDrag?: (id: string, lat: number, lng: number) => void;
};

export function usePlaceMarkers({
  map,
  pickup,
  destination,
  stops,
  onPickupDrag,
  onDestinationDrag,
  onStopDrag,
}: MarkersProps) {
  const markersRef = useRef<Marker[]>([]);

  useEffect(() => {
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (pickup) {
      const m = new MlMarker({
        element: makePin({ kind: "pickup" }),
        anchor: "bottom",
        draggable: true,
      })
        .setLngLat([pickup.lng, pickup.lat])
        .addTo(map);
      m.on("dragend", () => {
        const ll = m.getLngLat();
        onPickupDrag?.(ll.lat, ll.lng);
      });
      markersRef.current.push(m);
    }

    stops.forEach((stop, idx) => {
      const el = makePin({ kind: "stop", label: String(idx + 1) });
      const m = new MlMarker({ element: el, anchor: "center", draggable: true })
        .setLngLat([stop.lng, stop.lat])
        .addTo(map);
      m.on("dragend", () => {
        const ll = m.getLngLat();
        onStopDrag?.(stop.id, ll.lat, ll.lng);
      });
      markersRef.current.push(m);
    });

    if (destination) {
      const m = new MlMarker({
        element: makePin({ kind: "destination" }),
        anchor: "bottom",
        draggable: true,
      })
        .setLngLat([destination.lng, destination.lat])
        .addTo(map);
      m.on("dragend", () => {
        const ll = m.getLngLat();
        onDestinationDrag?.(ll.lat, ll.lng);
      });
      markersRef.current.push(m);
    }

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
    };
  }, [
    map,
    pickup,
    destination,
    stops,
    onPickupDrag,
    onDestinationDrag,
    onStopDrag,
  ]);
}
