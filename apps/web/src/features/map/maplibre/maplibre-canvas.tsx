"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import "@/features/map/maplibre/maplibre-chrome.css";

import type { Map as MaplibreMap, MapMouseEvent } from "maplibre-gl";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { reportMapFailure } from "@/features/map/map-provider";
import { AreaGeoLayers } from "@/features/map/maplibre/area-geo-layers";
import {
  applyBasemap,
  bindSatelliteImmersion,
  resetSatelliteCamera,
  STREET_MAX_ZOOM,
  type MapBasemap,
} from "@/features/map/maplibre/maplibre-basemap";
import {
  fromGoogleZoom,
  loadMaplibre,
  supportsWebGL2,
  type MaplibreLib,
} from "@/features/map/maplibre/maplibre-loader";
import type { LatLng } from "@/features/map/types";

/**
 * OpenFreeMap Liberty: streets, buildings, and place names as you zoom.
 * Positron omitted shops and neighbourhood labels.
 */
const MAPLIBRE_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

type MaplibreContextValue = { map: MaplibreMap; lib: MaplibreLib };

const MaplibreContext = createContext<MaplibreContextValue | null>(null);

/** Map + library once the style has loaded; `null` before that. */
export function useMaplibre(): MaplibreContextValue | null {
  return useContext(MaplibreContext);
}

type MaplibreCanvasProps = {
  className?: string;
  /** Initial centre (later camera moves come from fitBounds / controls). */
  defaultCenter: LatLng;
  /** Initial zoom expressed in Google zoom levels (converted internally). */
  defaultGoogleZoom: number;
  /** Tilt the camera so 3D models read as vehicles, not flat marks. */
  pitch?: number;
  /** Compass rotation, degrees clockwise from north. */
  bearing?: number;
  onClick?: (point: LatLng) => void;
  /** Malir Cantt / Askari overlay (loads only when the view touches that area). */
  areaLayers?: boolean;
  children?: ReactNode;
};

type Status = "loading" | "ready" | "failed";

/**
 * Client-only MapLibre map. Overlays (markers, lines, controls) are passed as
 * children and read the map from context, mirroring how the Google
 * implementation uses `@vis.gl/react-google-maps`' `<Map>` + `useMap()`.
 */
export function MaplibreCanvas({
  className,
  defaultCenter,
  defaultGoogleZoom,
  pitch = 0,
  bearing = 0,
  onClick,
  // Product maps stay clean — Malir research dots/lines are opt-in (maps-lab only).
  areaLayers = false,
  children,
}: MaplibreCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState<MaplibreContextValue | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [basemap, setBasemap] = useState<MapBasemap>("map");
  const basemapRef = useRef<MapBasemap>("map");

  // Initial camera only: read once, like Google's `defaultCenter`.
  const initialCamera = useRef({ defaultCenter, defaultGoogleZoom, pitch, bearing });
  const onClickRef = useRef(onClick);
  useEffect(() => {
    onClickRef.current = onClick;
  }, [onClick]);

  useEffect(() => {
    basemapRef.current = basemap;
  }, [basemap]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let map: MaplibreMap | null = null;
    let slowTimer = 0;
    let unbindImmersion: (() => void) | undefined;

    function fail(reason: string) {
      if (cancelled) return;
      setStatus("failed");
      reportMapFailure(reason);
    }

    if (!supportsWebGL2()) {
      // Deferred so the state update happens outside the effect body.
      queueMicrotask(() => fail("WebGL 2 is not available"));
      return () => {
        cancelled = true;
      };
    }

    loadMaplibre()
      .then((lib) => {
        if (cancelled) return;
        const {
          defaultCenter: c,
          defaultGoogleZoom: z,
          pitch: tilt,
          bearing: rotation,
        } = initialCamera.current;
        let loaded = false;
        slowTimer = window.setTimeout(() => {
          if (!loaded) fail("Map style timed out");
        }, 12_000);
        try {
          // Explicit pitch (e.g. mobility 3D preview) keeps tilt; product maps stay flat.
          const allowTilt = tilt > 0;
          map = new lib.Map({
            container,
            style: MAPLIBRE_STYLE_URL,
            center: [c.lng, c.lat],
            zoom: fromGoogleZoom(z),
            pitch: allowTilt ? tilt : 0,
            bearing: allowTilt ? rotation : 0,
            maxZoom: STREET_MAX_ZOOM,
            maxPitch: allowTilt ? 70 : 0,
            fadeDuration: 100,
            maxTileCacheSize: 96,
            // Product maps keep attribution off for a clean UI.
            attributionControl: false,
            dragRotate: allowTilt,
            pitchWithRotate: allowTilt,
            touchPitch: allowTilt,
            ...(allowTilt
              ? { canvasContextAttributes: { antialias: true } }
              : { canvasContextAttributes: { antialias: false } }),
          });
        } catch (error) {
          window.clearTimeout(slowTimer);
          fail(error instanceof Error ? error.message : "Map init failed");
          return;
        }
        const created = map;
        if (tilt <= 0) created.touchZoomRotate.disableRotation();

        created.on("load", () => {
          loaded = true;
          window.clearTimeout(slowTimer);
          if (!cancelled) {
            unbindImmersion = bindSatelliteImmersion(
              created,
              () => basemapRef.current,
            );
            setValue({ map: created, lib });
            setStatus("ready");
          }
        });
        created.on("error", (event) => {
          // Before the style loads, any error means no usable map
          // (bad style URL, blocked tile host…). Later tile hiccups are
          // non-fatal and MapLibre retries them.
          if (!loaded) {
            window.clearTimeout(slowTimer);
            fail(event.error?.message ?? "Map style failed to load");
          }
        });
        created.on("click", (event: MapMouseEvent) => {
          onClickRef.current?.({
            lat: event.lngLat.lat,
            lng: event.lngLat.lng,
          });
        });
      })
      .catch((error: unknown) => {
        fail(error instanceof Error ? error.message : "MapLibre failed to load");
      });

    return () => {
      cancelled = true;
      window.clearTimeout(slowTimer);
      unbindImmersion?.();
      setValue(null);
      map?.remove();
      map = null;
    };
  }, []);

  useEffect(() => {
    if (!value) return;
    applyBasemap(value.map, basemap);
  }, [value, basemap]);

  return (
    <div className={`relative overflow-hidden ${className ?? ""}`}>
      {/* Sized explicitly: maplibre-gl.css forces `position: relative` on
          the container, so inset-based sizing would collapse to 0 height. */}
      <div ref={containerRef} className="h-full w-full" />
      {status === "failed" ? (
        <div
          role="status"
          className="absolute inset-0 flex items-center justify-center bg-[color-mix(in_srgb,var(--color-fg)_4%,var(--color-bg))] px-6 text-center text-[13px] text-[var(--color-fg-muted)]"
        >
          The map couldn’t load.
        </div>
      ) : null}
      {status === "failed" ? null : (
        <MaplibreContext.Provider value={value}>
          {areaLayers ? <AreaGeoLayers /> : null}
          {children}
        </MaplibreContext.Provider>
      )}
      {status === "failed" ? null : (
        <div className="absolute right-3 top-3 z-30 flex flex-col items-end gap-2">
          <div
            className="flex rounded-full bg-white/95 p-0.5 shadow-md"
            role="group"
            aria-label="Base map"
          >
            <BasemapButton
              label="Map"
              active={basemap === "map"}
              onClick={() => setBasemap("map")}
            />
            <BasemapButton
              label="Satellite"
              active={basemap === "satellite"}
              onClick={() => setBasemap("satellite")}
            />
          </div>
          {basemap === "satellite" && value ? (
            <button
              type="button"
              onClick={() => resetSatelliteCamera(value.map)}
              className="rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-semibold text-[#334155] shadow-md"
              aria-label="Reset north up"
            >
              North
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

function BasemapButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-[12px] font-semibold ${
        active ? "bg-[#0F5C4C] text-white" : "text-[#334155]"
      }`}
    >
      {label}
    </button>
  );
}
