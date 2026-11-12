"use client";

import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { useEffect } from "react";

import {
  LEAFLET_MAP_TILES,
  LEAFLET_MAP_LABELS_TILES,
  LEAFLET_MAP_MAX_NATIVE_ZOOM,
  LEAFLET_MAX_ZOOM,
} from "@/features/routes/map/leaflet-map-shared";

import "leaflet/dist/leaflet.css";

const PAKISTAN_CENTER: [number, number] = [30.3753, 69.3451];

const markerIcon = L.divIcon({
  className: "",
  html: `<span style="display:block;width:18px;height:18px;border-radius:9999px;background:var(--color-brand,#2563eb);border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.25)"></span>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

type MapClickHandlerProps = {
  onPick: (lat: number, lng: number) => void;
};

function MapClickHandler({ onPick }: MapClickHandlerProps) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

type LocationMapProps = {
  lat?: number;
  lng?: number;
  onPick: (lat: number, lng: number) => void;
  className?: string;
};

export function LocationMap({ lat, lng, onPick, className }: LocationMapProps) {
  const center: [number, number] =
    typeof lat === "number" && typeof lng === "number"
      ? [lat, lng]
      : PAKISTAN_CENTER;
  const zoom = typeof lat === "number" && typeof lng === "number" ? 14 : 6;

  return (
    <div className={className}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        className="cc-route-map h-[220px] w-full overflow-hidden rounded-[16px]"
        attributionControl={false}
        zoomControl
      >
        <TileLayer
          url={LEAFLET_MAP_TILES}
          maxZoom={LEAFLET_MAX_ZOOM}
          maxNativeZoom={LEAFLET_MAP_MAX_NATIVE_ZOOM}
          className="cc-tiles"
        />
        <TileLayer
          url={LEAFLET_MAP_LABELS_TILES}
          maxZoom={LEAFLET_MAX_ZOOM}
          maxNativeZoom={LEAFLET_MAP_MAX_NATIVE_ZOOM}
          className="cc-tiles cc-tiles--labels"
        />
        <MapClickHandler onPick={onPick} />
        {typeof lat === "number" && typeof lng === "number" ? (
          <Marker position={[lat, lng]} icon={markerIcon} />
        ) : null}
        <Recenter lat={lat} lng={lng} />
      </MapContainer>
    </div>
  );
}

function Recenter({ lat, lng }: { lat?: number; lng?: number }) {
  const map = useMap();
  useEffect(() => {
    if (typeof lat === "number" && typeof lng === "number") {
      map.setView([lat, lng], Math.max(map.getZoom(), 13), { animate: true });
    }
  }, [lat, lng, map]);
  return null;
}
