"use client";

import { TileLayer } from "react-leaflet";

import {
  LEAFLET_MAP_LABELS_TILES,
  LEAFLET_MAP_MAX_NATIVE_ZOOM,
  LEAFLET_MAP_TILES,
  LEAFLET_MAX_ZOOM,
} from "@/features/routes/map/leaflet-map-shared";

type ProfessionalBasemapLayersProps = {
  opacity?: number;
  zIndex?: number;
};

/** Esri gray canvas + reference labels — keyless, no Carto watermark. */
export function ProfessionalBasemapLayers({
  opacity = 1,
  zIndex = 1,
}: ProfessionalBasemapLayersProps) {
  return (
    <>
      <TileLayer
        url={LEAFLET_MAP_TILES}
        maxZoom={LEAFLET_MAX_ZOOM}
        maxNativeZoom={LEAFLET_MAP_MAX_NATIVE_ZOOM}
        keepBuffer={4}
        updateWhenIdle
        updateWhenZooming={false}
        className="cc-tiles cc-tiles--pro"
        opacity={opacity}
        zIndex={zIndex}
      />
      <TileLayer
        url={LEAFLET_MAP_LABELS_TILES}
        maxZoom={LEAFLET_MAX_ZOOM}
        maxNativeZoom={LEAFLET_MAP_MAX_NATIVE_ZOOM}
        keepBuffer={4}
        updateWhenIdle
        updateWhenZooming={false}
        className="cc-tiles cc-tiles--labels"
        opacity={opacity * 0.85}
        zIndex={zIndex + 1}
      />
    </>
  );
}
