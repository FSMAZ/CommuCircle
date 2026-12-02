"use client";

import type {
  GeoJSONSource,
  LayerSpecification,
  Map as MaplibreMap,
  MapLayerMouseEvent,
  Marker,
  Popup,
} from "maplibre-gl";
import { Layers, Search, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  AREA_GEO_ATTRIBUTION,
  AREA_GEO_LAYERS,
  boundsIntersectDataset,
  fetchAreaAutocomplete,
  fetchAreaLayer,
  type AreaGeoLayerName,
  type AreaSuggestion,
} from "@/features/area-geo/area-geo-api";
import { useMaplibre } from "@/features/map/maplibre/maplibre-canvas";

/**
 * Malir Cantt / Askari dataset overlay for every MapLibre map: area outlines,
 * roads with real or approximate gali names, chowks, check posts, A–Z places
 * and gali labels, plus a local search box. Loads only when the viewport
 * touches the dataset, and shows the ODbL attribution while visible.
 */

const PREFIX = "cc-mca-";
const MIN_LOAD_ZOOM = 10.5;
const FONT = ["Noto Sans Regular"];
const FONT_ITALIC = ["Noto Sans Italic"];
const FONT_BOLD = ["Noto Sans Bold"];

const LAYER_LABELS: Record<AreaGeoLayerName, string> = {
  boundaries: "Areas & phases",
  roads: "Roads",
  intersections: "Intersections",
  chowks: "Chowks",
  gates: "Check posts",
  places: "Places (masjid, shops…)",
  galis: "Gali labels (approx.)",
};

/** Rider-facing maps: no dots/lines until someone opts in from the panel. */
const DEFAULT_VISIBLE: Record<AreaGeoLayerName, boolean> = {
  boundaries: false,
  roads: false,
  intersections: false,
  chowks: false,
  gates: false,
  places: false,
  galis: false,
};

const PLACE_COLORS: Array<[string, string]> = [
  ["MOSQUE", "#0F766E"],
  ["RESTAURANT", "#EA580C"],
  ["CAFE", "#EA580C"],
  ["SCHOOL", "#2563EB"],
  ["COLLEGE_UNIVERSITY", "#2563EB"],
  ["PARK", "#16A34A"],
  ["SPORTS", "#16A34A"],
  ["HOSPITAL_CLINIC", "#DC2626"],
  ["PHARMACY", "#DC2626"],
  ["MALL_MARKET", "#9333EA"],
  ["SHOP", "#9333EA"],
  ["SUPERMARKET_GROCERY", "#9333EA"],
  ["LIBRARY", "#0891B2"],
];

const placeColor = [
  "match",
  ["get", "category"],
  ...PLACE_COLORS.flat(),
  "#475569",
] as unknown as string;

/** MapLibre layers per dataset layer (all ids start with `cc-` so basemap switching leaves them on). */
function layerSpecs(name: AreaGeoLayerName): LayerSpecification[] {
  const source = `${PREFIX}${name}`;
  switch (name) {
    case "boundaries":
      return [
        {
          id: `${source}-fill`,
          type: "fill",
          source,
          filter: ["!=", ["get", "level"], "area"],
          paint: { "fill-color": "#0F5C4C", "fill-opacity": 0.05 },
        },
        {
          id: `${source}-line`,
          type: "line",
          source,
          paint: {
            "line-color": ["match", ["get", "level"], "area", "#0F5C4C", "askari_phase", "#B45309", "#0F766E"],
            "line-width": ["match", ["get", "level"], "area", 2.5, 1.5],
            "line-dasharray": [3, 2],
          },
        },
        {
          id: `${source}-label`,
          type: "symbol",
          source,
          minzoom: 12,
          // LOW / UNVERIFIED sub-areas keep their outline but get no name label.
          filter: [
            "all",
            ["!=", ["get", "level"], "area"],
            ["has", "name"],
            ["in", ["get", "confidence"], ["literal", ["HIGH", "MEDIUM"]]],
          ],
          layout: {
            "text-field": ["get", "name"],
            "text-font": FONT_BOLD,
            "text-size": 12,
            "symbol-placement": "point",
            "text-max-width": 9,
          },
          paint: { "text-color": "#0F5C4C", "text-halo-color": "#FFFFFF", "text-halo-width": 1.6 },
        },
      ];
    case "roads":
      return [
        {
          id: `${source}-line`,
          type: "line",
          source,
          filter: ["!=", ["get", "category"], "LANE_PATH"],
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": ["match", ["get", "category"], "MAIN", "#F59E0B", "INTERNAL", "#FBBF24", "#CBD5E1"],
            "line-opacity": 0.85,
            "line-width": [
              "interpolate", ["linear"], ["zoom"],
              12, ["match", ["get", "category"], "MAIN", 2, 0.6],
              17, ["match", ["get", "category"], "MAIN", 7, "INTERNAL", 5, 3],
            ],
          },
        },
        {
          id: `${source}-label`,
          type: "symbol",
          source,
          // Named roads (Road 1–5, Fouji Road, …) earlier; skip approximate gali locators.
          minzoom: 13,
          filter: ["all", ["has", "name"], ["!=", ["get", "approximate"], true]],
          layout: {
            "symbol-placement": "line",
            "text-field": ["get", "name"],
            "text-font": FONT_BOLD,
            "text-size": [
              "interpolate",
              ["linear"],
              ["zoom"],
              13,
              11,
              16,
              13,
            ],
          },
          paint: { "text-color": "#1E293B", "text-halo-color": "#FFFFFF", "text-halo-width": 1.5 },
        },
      ];
    case "intersections":
      return [
        {
          id: `${source}-dot`,
          type: "circle",
          source,
          minzoom: 15,
          paint: { "circle-radius": 2.5, "circle-color": "#64748B", "circle-opacity": 0.7 },
        },
      ];
    case "chowks":
      return [
        {
          id: `${source}-dot`,
          type: "circle",
          source,
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 3, 16, 7],
            "circle-color": "#FFFFFF",
            "circle-stroke-color": "#0F5C4C",
            "circle-stroke-width": 2,
          },
        },
        {
          id: `${source}-label`,
          type: "symbol",
          source,
          minzoom: 14,
          filter: ["has", "name"],
          layout: {
            "text-field": ["get", "name"],
            "text-font": FONT_BOLD,
            "text-size": 11,
            "text-offset": [0, 1.1],
            "text-anchor": "top",
            "text-max-width": 10,
          },
          paint: { "text-color": "#0F5C4C", "text-halo-color": "#FFFFFF", "text-halo-width": 1.5 },
        },
      ];
    case "gates":
      return [
        {
          id: `${source}-dot`,
          type: "circle",
          source,
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 5, 16, 9],
            "circle-color": "#DC2626",
            "circle-stroke-color": "#FFFFFF",
            "circle-stroke-width": 2,
          },
        },
        {
          id: `${source}-label`,
          type: "symbol",
          source,
          minzoom: 12,
          layout: {
            "text-field": ["concat", ["get", "name"], "\n(unconfirmed)"],
            "text-font": FONT_BOLD,
            "text-size": 11,
            "text-offset": [0, 1.2],
            "text-anchor": "top",
          },
          paint: { "text-color": "#B91C1C", "text-halo-color": "#FFFFFF", "text-halo-width": 1.6 },
        },
      ];
    case "places":
      return [
        {
          id: `${source}-dot`,
          type: "circle",
          source,
          minzoom: 11,
          filter: ["==", ["get", "trusted"], true],
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 3.5, 17, 7],
            "circle-color": placeColor,
            "circle-stroke-color": "#FFFFFF",
            "circle-stroke-width": 1.5,
          },
        },
        {
          id: `${source}-label`,
          type: "symbol",
          source,
          // Show masjid / shop names earlier than approximate gali labels.
          minzoom: 13,
          filter: ["==", ["get", "trusted"], true],
          layout: {
            "text-field": ["get", "name"],
            "text-font": FONT_BOLD,
            "text-size": 12,
            "text-offset": [0, 0.95],
            "text-anchor": "top",
            "text-max-width": 10,
          },
          paint: { "text-color": placeColor, "text-halo-color": "#FFFFFF", "text-halo-width": 1.6 },
        },
      ];
    case "galis":
      return [
        {
          id: `${source}-label`,
          type: "symbol",
          source,
          minzoom: 16,
          layout: {
            // Generated locators, never official names: always marked approximate.
            "text-field": ["concat", ["get", "name"], " (approx.)"],
            "text-font": FONT_ITALIC,
            "text-size": 10,
            "text-max-width": 8,
          },
          paint: { "text-color": "#64748B", "text-halo-color": "#FFFFFF", "text-halo-width": 1.3 },
        },
      ];
  }
}

const CLICKABLE = [
  `${PREFIX}gates-dot`,
  `${PREFIX}chowks-dot`,
  `${PREFIX}places-dot`,
  `${PREFIX}roads-line`,
  `${PREFIX}galis-label`,
];

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function popupHtml(layerId: string, p: Record<string, unknown>): string | null {
  const name = typeof p.name === "string" && p.name ? p.name : null;
  if (!name) return null;
  let hint = "";
  if (layerId.includes("gates")) hint = "Check post · unconfirmed location, not field-verified";
  else if (layerId.includes("galis") || p.approximate === true) hint = "Approximate name, not an official street name";
  else if (p.descriptive === true) hint = "Descriptive label, not an official name";
  else if (typeof p.category === "string") hint = p.category.replace(/_/g, " ").toLowerCase();
  return `<div style="font:13px/1.35 system-ui;max-width:220px"><strong>${escapeHtml(name)}</strong>${
    hint ? `<div style="color:#64748B;font-size:11px;margin-top:2px">${escapeHtml(hint)}</div>` : ""
  }</div>`;
}

function firstOverlayLayerId(map: MaplibreMap): string | undefined {
  // Sit above the basemap (incl. the satellite raster, which lives low in the
  // stack) but under the product's own route, zone and radius overlays.
  return map
    .getStyle()
    ?.layers?.find((l) => /^cc-(line|zone|radius)/.test(l.id))?.id;
}

export function AreaGeoLayers() {
  const ctx = useMaplibre();
  const [active, setActive] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [visible, setVisible] = useState(DEFAULT_VISIBLE);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AreaSuggestion[]>([]);
  const [searchError, setSearchError] = useState(false);
  const markerRef = useRef<Marker | null>(null);
  const popupRef = useRef<Popup | null>(null);

  // Activate once the viewport touches the dataset.
  useEffect(() => {
    if (!ctx) return;
    const { map } = ctx;
    const check = () => {
      const b = map.getBounds();
      const touches =
        map.getZoom() >= MIN_LOAD_ZOOM &&
        boundsIntersectDataset({ south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() });
      setActive(touches);
    };
    check();
    map.on("moveend", check);
    return () => {
      map.off("moveend", check);
    };
  }, [ctx]);

  // Only pull GeoJSON when the rider opens the panel AND turns a layer on —
  // never paint research dots on the default product map.
  const anyLayerOn = AREA_GEO_LAYERS.some((name) => visible[name]);
  useEffect(() => {
    if (!ctx || !active || !panelOpen || !anyLayerOn || loaded) return;
    const { map } = ctx;
    let cancelled = false;
    Promise.all(
      AREA_GEO_LAYERS.map((name) =>
        fetchAreaLayer(name)
          .then((fc) => ({ name, fc }))
          .catch(() => null),
      ),
    ).then((list) => {
      if (cancelled || !map.getStyle()) return;
      const before = firstOverlayLayerId(map);
      for (const item of list) {
        if (!item) continue;
        const id = `${PREFIX}${item.name}`;
        const data = { type: "FeatureCollection", features: item.fc.features } as GeoJSON.FeatureCollection;
        const existing = map.getSource(id) as GeoJSONSource | undefined;
        if (existing) existing.setData(data);
        else map.addSource(id, { type: "geojson", data });
        for (const spec of layerSpecs(item.name)) {
          if (!map.getLayer(spec.id)) {
            map.addLayer(spec, before);
            // Fresh layers stay hidden until the visibility effect opts them in.
            map.setLayoutProperty(spec.id, "visibility", "none");
          }
        }
      }
      if (list.some(Boolean)) setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [ctx, active, panelOpen, anyLayerOn, loaded]);

  // Visibility toggles.
  useEffect(() => {
    if (!ctx || !loaded) return;
    const { map } = ctx;
    for (const name of AREA_GEO_LAYERS) {
      for (const spec of layerSpecs(name)) {
        if (map.getLayer(spec.id)) {
          map.setLayoutProperty(spec.id, "visibility", visible[name] ? "visible" : "none");
        }
      }
    }
  }, [ctx, loaded, visible]);

  // Feature popups.
  useEffect(() => {
    if (!ctx || !loaded) return;
    const { map, lib } = ctx;
    const onClick = (e: MapLayerMouseEvent) => {
      const f = e.features?.[0];
      if (!f) return;
      const html = popupHtml(f.layer.id, f.properties ?? {});
      if (!html) return;
      popupRef.current?.remove();
      popupRef.current = new lib.Popup({ closeButton: false, offset: 10 }).setLngLat(e.lngLat).setHTML(html).addTo(map);
    };
    const enter = () => (map.getCanvas().style.cursor = "pointer");
    const leave = () => (map.getCanvas().style.cursor = "");
    for (const id of CLICKABLE) {
      if (!map.getLayer(id)) continue;
      map.on("click", id, onClick);
      map.on("mouseenter", id, enter);
      map.on("mouseleave", id, leave);
    }
    return () => {
      for (const id of CLICKABLE) {
        map.off("click", id, onClick);
        map.off("mouseenter", id, enter);
        map.off("mouseleave", id, leave);
      }
    };
  }, [ctx, loaded]);

  // Debounced local search.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const t = window.setTimeout(() => {
      fetchAreaAutocomplete(q, ctrl.signal, 8)
        .then((r) => {
          setResults(r.results);
          setSearchError(false);
        })
        .catch((e: unknown) => {
          if ((e as Error)?.name !== "AbortError") setSearchError(true);
        });
    }, 180);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [query]);

  const goTo = useCallback(
    (s: AreaSuggestion) => {
      if (!ctx) return;
      const { map, lib } = ctx;
      markerRef.current?.remove();
      markerRef.current = new lib.Marker({ color: "#0F5C4C" }).setLngLat([s.lon, s.lat]).addTo(map);
      popupRef.current?.remove();
      const hint = s.hint ? `<div style="color:#64748B;font-size:11px;margin-top:2px">${escapeHtml(s.hint)}</div>` : "";
      popupRef.current = new lib.Popup({ closeButton: false, offset: 28 })
        .setLngLat([s.lon, s.lat])
        .setHTML(`<div style="font:13px/1.35 system-ui;max-width:220px"><strong>${escapeHtml(s.name)}</strong>${hint}</div>`)
        .addTo(map);
      map.flyTo({ center: [s.lon, s.lat], zoom: s.kind === "phase" || s.kind === "area" ? 14 : 17 });
      setResults([]);
    },
    [ctx],
  );

  useEffect(
    () => () => {
      markerRef.current?.remove();
      popupRef.current?.remove();
    },
    [],
  );

  if (!ctx || !active) return null;
  const shown = query.trim().length >= 2 ? results : [];

  return (
    <>
      <div className="absolute bottom-3 left-3 z-30 flex max-w-[calc(100%-1.5rem)] flex-col items-start gap-2">
        {panelOpen ? (
          <div className="w-[272px] max-w-full rounded-[14px] bg-white/97 p-3 text-[#0F172A] shadow-lg" data-testid="area-geo-panel">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[13px] font-semibold">Malir Cantt &amp; Askari</p>
              <button type="button" aria-label="Close area layers" onClick={() => setPanelOpen(false)} className="text-[#64748B]">
                <X className="size-4" />
              </button>
            </div>
            <label className="flex items-center gap-2 rounded-[10px] border border-[#E2E8F0] px-2 py-1.5">
              <Search className="size-4 shrink-0 text-[#64748B]" />
              <input
                aria-label="Search Malir Cantt and Askari"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Place, road, chowk, gali, check post"
                className="w-full bg-transparent text-[13px] outline-none"
              />
            </label>
            {shown.length > 0 ? (
              <ul className="mt-1 max-h-56 overflow-y-auto" role="listbox" aria-label="Area search results">
                {shown.map((s) => (
                  <li key={`${s.kind}:${s.id}`}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => goTo(s)}
                      className="flex w-full flex-col items-start rounded-[8px] px-2 py-1.5 text-left hover:bg-[#F1F5F9]"
                    >
                      <span className="flex items-center gap-1.5 text-[13px] font-medium">
                        {s.name.split(" · ")[0]}
                        {s.approximate ? (
                          <span className="rounded-full bg-[#F1F5F9] px-1.5 text-[10px] font-semibold uppercase text-[#64748B]">Approx.</span>
                        ) : null}
                        {s.unconfirmed ? (
                          <span className="rounded-full bg-[#FEF2F2] px-1.5 text-[10px] font-semibold uppercase text-[#B91C1C]">Unconfirmed</span>
                        ) : null}
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        {[kindLabel(s), s.name.split(" · ")[1] ?? s.context].filter(Boolean).join(" · ")}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : query.trim().length >= 2 && searchError ? (
              <p className="mt-1 px-1 text-[11px] text-[#B91C1C]">Area search is unavailable right now.</p>
            ) : null}
            <fieldset className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1">
              <legend className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Layers</legend>
              {AREA_GEO_LAYERS.map((name) => (
                <label key={name} className="flex items-center gap-1.5 text-[12px]">
                  <input
                    type="checkbox"
                    checked={visible[name]}
                    onChange={(e) => setVisible((v) => ({ ...v, [name]: e.target.checked }))}
                  />
                  {LAYER_LABELS[name]}
                </label>
              ))}
            </fieldset>
            <p className="mt-2 text-[10px] leading-snug text-[#64748B]">
              Layers are off by default so the rider map stays clean. Turn on only what you need. Check posts are unconfirmed; gali names are approximate.
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-semibold text-[#0F5C4C] shadow-md"
          >
            <Layers className="size-4" />
            Area layers
          </button>
        )}
      </div>
      {loaded ? (
        <p className="pointer-events-none absolute bottom-1 right-2 z-30 rounded bg-white/80 px-1.5 text-[10px] text-[#334155]">
          Area data {AREA_GEO_ATTRIBUTION}
        </p>
      ) : null}
    </>
  );
}

function kindLabel(s: AreaSuggestion): string {
  switch (s.kind) {
    case "place":
      return (s.category ?? "Place").replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
    case "gali":
      return "Gali (approximate)";
    case "gate":
      return "Check post";
    case "phase":
      return "Phase / sub-area";
    default:
      return s.kind.charAt(0).toUpperCase() + s.kind.slice(1);
  }
}
