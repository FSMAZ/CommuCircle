"use client";

import type { Map as MapLibreMap } from "maplibre-gl";
import { createContext, useContext } from "react";

export const MapInstanceContext = createContext<MapLibreMap | null>(null);

export function useMapInstance() {
  return useContext(MapInstanceContext);
}
