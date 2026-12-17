"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Circle,
  LocateFixed,
  MapPin,
  Navigation2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import {
  searchPlacesDetailed,
  type SearchPlacesResult,
} from "./maps-api-client";
import { resetPlacesSession } from "./google-places-search";
import { useRideComposer } from "./ride-composer-store";
import type { MapPlace, SearchHit, SelectionMode } from "./types";
import { Button, Loader, Skeleton } from "./ui";

function fmtDistance(m: number) {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

function fmtDuration(s: number) {
  const mins = Math.round(s / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

function toPlace(hit: SearchHit): MapPlace {
  return {
    id: hit.id,
    label: hit.label,
    lat: hit.lat,
    lng: hit.lng,
    subtitle: hit.subtitle,
  };
}

export function DirectionsPanel() {
  const pickup = useRideComposer((s) => s.pickup);
  const destination = useRideComposer((s) => s.destination);
  const stops = useRideComposer((s) => s.stops);
  const route = useRideComposer((s) => s.route);
  const routing = useRideComposer((s) => s.routing);
  const routeError = useRideComposer((s) => s.routeError);
  const selectionMode = useRideComposer((s) => s.selectionMode);
  const setSelectionMode = useRideComposer((s) => s.setSelectionMode);
  const setPickup = useRideComposer((s) => s.setPickup);
  const setDestination = useRideComposer((s) => s.setDestination);
  const addStop = useRideComposer((s) => s.addStop);
  const removeStop = useRideComposer((s) => s.removeStop);
  const resetDraft = useRideComposer((s) => s.resetDraft);

  const [startQ, setStartQ] = useState("");
  const [destQ, setDestQ] = useState("");
  const [stopQ, setStopQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searchHint, setSearchHint] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const startRef = useRef<HTMLInputElement>(null);
  const destRef = useRef<HTMLInputElement>(null);
  const stopRef = useRef<HTMLInputElement>(null);

  const activeQuery =
    selectionMode === "destination"
      ? destQ
      : selectionMode === "stop"
        ? stopQ
        : startQ;

  useEffect(() => {
    if (!activeQuery.trim()) {
      setHits([]);
      setSearchHint(null);
      return;
    }
    const t = window.setTimeout(() => {
      startTransition(() => {
        void searchPlacesDetailed(activeQuery)
          .then((res: SearchPlacesResult) => {
            setHits(res.hits);
            if (!res.hits.length && res.meta.message) {
              setSearchHint(res.meta.message);
            } else if (!res.hits.length) {
              setSearchHint(null);
            } else {
              setSearchHint(null);
            }
          })
          .catch(() => {
            setHits([]);
            setSearchHint(
              "Search fail — Google Cloud pe Billing + Places API (New) check karo.",
            );
          });
      });
    }, 220);
    return () => window.clearTimeout(t);
  }, [activeQuery]);

  // Keep input text in sync when place selected / cleared
  useEffect(() => {
    setStartQ(pickup?.label ?? "");
  }, [pickup?.label]);
  useEffect(() => {
    setDestQ(destination?.label ?? "");
  }, [destination?.label]);

  const focusField = (mode: SelectionMode) => {
    setSelectionMode(mode);
    setHits([]);
    window.setTimeout(() => {
      if (mode === "destination") destRef.current?.focus();
      else if (mode === "stop") stopRef.current?.focus();
      else startRef.current?.focus();
    }, 0);
  };

  const applyHit = (hit: SearchHit) => {
    resetPlacesSession();
    const place = toPlace(hit);
    if (selectionMode === "stop") {
      addStop(place);
      setStopQ("");
    } else if (selectionMode === "destination") {
      setDestination(place);
      setDestQ(place.label);
    } else {
      setPickup(place);
      setStartQ(place.label);
      window.setTimeout(() => focusField("destination"), 50);
    }
    setHits([]);
    setSearchHint(null);
  };

  const useGps = () => {
    if (!navigator.geolocation) return;
    focusField("pickup");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPickup({
          id: `gps-${Date.now()}`,
          label: "Current location",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          subtitle: "GPS",
        });
        setStartQ("Current location");
        window.setTimeout(() => focusField("destination"), 80);
      },
      () => undefined,
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <motion.aside
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      className="pointer-events-auto absolute top-3 left-3 z-30 w-[min(100%-1.5rem,380px)] sm:top-4 sm:left-4"
    >
      <div className="overflow-hidden rounded-2xl border border-black/8 bg-white shadow-[0_2px_12px_rgba(0,0,0,0.18),0_8px_28px_rgba(0,0,0,0.12)]">
        <div className="flex items-center justify-between border-b border-black/6 px-4 py-3">
          <div>
            <div className="text-[11px] font-medium tracking-[0.14em] text-[#80868b] uppercase">
              CommuCircle
            </div>
            <div className="text-base font-semibold text-[#202124]">
              Directions
            </div>
          </div>
          <button
            type="button"
            onClick={useGps}
            className="flex items-center gap-1.5 rounded-full border border-black/8 bg-[#f8f9fa] px-2.5 py-1.5 text-[11px] font-medium text-[#1a73e8] hover:bg-[#e8f0fe]"
          >
            <LocateFixed className="size-3.5" />
            My location
          </button>
        </div>

        <div className="space-y-0 px-3 py-3">
          <FieldRow
            icon={<Circle className="size-3.5 fill-[#1a73e8] text-[#1a73e8]" />}
            label="Start location"
            placeholder="Search gali, building, area…"
            value={startQ}
            active={selectionMode === "pickup"}
            inputRef={startRef}
            onFocus={() => focusField("pickup")}
            onChange={(v) => {
              setStartQ(v);
              focusField("pickup");
            }}
            onClear={
              pickup || startQ
                ? () => {
                    setPickup(null);
                    setStartQ("");
                    focusField("pickup");
                  }
                : undefined
            }
            connector
          />

          {stops.map((stop, idx) => (
            <div
              key={stop.id}
              className="relative mb-1.5 flex items-stretch gap-3"
            >
              <div className="flex w-6 flex-col items-center pt-3">
                <span className="flex size-5 items-center justify-center rounded-full border-2 border-[#1a73e8] bg-white text-[10px] font-bold text-[#202124]">
                  {idx + 1}
                </span>
                <div className="mt-1 w-px flex-1 border-l border-dashed border-black/15" />
              </div>
              <div className="min-w-0 flex-1 rounded-xl border border-black/8 bg-[#f8f9fa] px-3 py-2.5">
                <div className="text-[10px] tracking-[0.12em] text-[#80868b] uppercase">
                  Stop {idx + 1}
                </div>
                <div className="truncate text-sm font-medium text-[#202124]">
                  {stop.label}
                </div>
              </div>
              <button
                type="button"
                aria-label="Remove stop"
                onClick={() => removeStop(stop.id)}
                className="self-center text-[#80868b] hover:text-[#d93025]"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}

          <FieldRow
            icon={<MapPin className="size-4 text-[#ea4335]" />}
            label="Destination"
            placeholder="Search any place in Karachi…"
            value={destQ}
            active={selectionMode === "destination"}
            inputRef={destRef}
            onFocus={() => focusField("destination")}
            onChange={(v) => {
              setDestQ(v);
              focusField("destination");
            }}
            onClear={
              destination || destQ
                ? () => {
                    setDestination(null);
                    setDestQ("");
                    focusField("destination");
                  }
                : undefined
            }
          />

          <button
            type="button"
            onClick={() => {
              focusField("stop");
              setStopQ("");
            }}
            className={`mt-2 flex w-full items-center gap-3 rounded-xl border border-dashed px-3 py-2.5 text-sm transition ${
              selectionMode === "stop"
                ? "border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8]"
                : "border-black/15 text-[#5f6368] hover:border-[#1a73e8]/50 hover:bg-[#f8f9fa] hover:text-[#202124]"
            }`}
          >
            <Plus className="size-4" />
            Add destination
            {selectionMode === "stop" ? (
              <span className="ml-auto text-[11px] text-[#1967d2]">
                Type or tap map
              </span>
            ) : null}
          </button>

          {selectionMode === "stop" ? (
            <div className="mt-2">
              <input
                ref={stopRef}
                value={stopQ}
                onChange={(e) => setStopQ(e.target.value)}
                placeholder="Search any place…"
                className="w-full rounded-xl border border-[#1a73e8]/40 bg-[#f8f9fa] px-3 py-2.5 text-sm text-[#202124] outline-none placeholder:text-[#80868b] focus:border-[#1a73e8] focus:bg-white"
              />
            </div>
          ) : null}
        </div>

        <AnimatePresence>
          {activeQuery.trim() || pending ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="border-t border-black/6"
            >
              <div className="max-h-56 overflow-y-auto px-1 py-1">
                {pending ? (
                  <div className="space-y-2 p-3">
                    <Skeleton className="h-9" />
                    <Skeleton className="h-9" />
                  </div>
                ) : null}
                {hits.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => applyHit(hit)}
                    className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[#f1f3f4]"
                  >
                    <MapPin className="mt-0.5 size-4 shrink-0 text-[#1a73e8]" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-[#202124]">
                        {hit.label}
                      </span>
                      {hit.subtitle ? (
                        <span className="text-[11px] text-[#80868b]">
                          {hit.subtitle}
                        </span>
                      ) : null}
                    </span>
                  </button>
                ))}
                {!pending && activeQuery.trim() && hits.length === 0 ? (
                  <div className="space-y-1.5 px-3 py-3 text-xs text-[#80868b]">
                    <div>No match for “{activeQuery}”.</div>
                    {searchHint ? (
                      <div className="rounded-lg bg-[#fce8e6] px-2.5 py-2 text-[11px] leading-snug text-[#c5221f]">
                        {searchHint}
                      </div>
                    ) : (
                      <div>Try another name, or tap the map.</div>
                    )}
                  </div>
                ) : null}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="border-t border-black/6 px-4 py-3">
          {routing ? (
            <div className="flex items-center gap-2 text-sm text-[#5f6368]">
              <Loader />
              Calculating route…
            </div>
          ) : route ? (
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-lg font-semibold text-[#d93025]">
                  {fmtDuration(route.durationSeconds)}
                </div>
                <div className="text-xs text-[#5f6368]">
                  {fmtDistance(route.distanceMeters)}
                </div>
              </div>
              <div className="flex items-center gap-1 text-xs text-[#5f6368]">
                <Navigation2 className="size-3.5 text-[#188038]" />
                Route ready
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#80868b]">
              Koi bhi address / area type karo (jaise Haji Camp) — list se
              select karo, ya map pe tap karo.
            </p>
          )}
          {routeError ? (
            <div className="mt-2 text-xs text-[#d93025]">{routeError}</div>
          ) : null}
        </div>

        {(pickup || destination) && (
          <div className="border-t border-black/6 px-3 py-2">
            <Button
              size="sm"
              variant="ghost"
              className="w-full text-[#5f6368] hover:text-[#d93025]"
              onClick={() => {
                resetDraft();
                setStartQ("");
                setDestQ("");
                setStopQ("");
                focusField("pickup");
              }}
            >
              Clear route
            </Button>
          </div>
        )}
      </div>
    </motion.aside>
  );
}

function FieldRow({
  icon,
  label,
  placeholder,
  value,
  active,
  inputRef,
  onFocus,
  onChange,
  onClear,
  connector,
}: {
  icon: React.ReactNode;
  label: string;
  placeholder: string;
  value: string;
  active?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onFocus: () => void;
  onChange: (v: string) => void;
  onClear?: () => void;
  connector?: boolean;
}) {
  return (
    <div className="relative flex items-stretch gap-3">
      <div className="flex w-6 flex-col items-center pt-3">
        {icon}
        {connector ? (
          <div className="mt-1 w-px flex-1 border-l border-dashed border-black/15" />
        ) : null}
      </div>
      <div
        className={`mb-1.5 min-w-0 flex-1 rounded-xl border px-3 py-2 transition ${
          active
            ? "border-[#1a73e8] bg-[#e8f0fe] shadow-[0_0_0_1px_#1a73e8]"
            : "border-black/8 bg-[#f8f9fa]"
        }`}
      >
        <div className="text-[10px] tracking-[0.12em] text-[#80868b] uppercase">
          {label}
        </div>
        <input
          ref={inputRef}
          aria-label={label}
          value={value}
          onFocus={onFocus}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="mt-0.5 w-full bg-transparent text-sm font-medium text-[#202124] outline-none placeholder:font-normal placeholder:text-[#80868b]"
        />
      </div>
      {onClear ? (
        <button
          type="button"
          aria-label={`Clear ${label}`}
          onClick={onClear}
          className="mb-1.5 self-center text-[#80868b] hover:text-[#d93025]"
        >
          <X className="size-4" />
        </button>
      ) : (
        <span className="w-4" />
      )}
    </div>
  );
}
