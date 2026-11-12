"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Clock3,
  Heart,
  LocateFixed,
  Mic,
  Search,
  Star,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { POPULAR_PLACES } from "./constants";
import { searchPlaces } from "./maps-api-client";
import { useRideComposer } from "./ride-composer-store";
import type { MapPlace, SearchHit } from "./types";
import { Badge, Button, EmptyState, Input, Skeleton } from "./ui";

function toPlace(hit: SearchHit): MapPlace {
  return {
    id: hit.id,
    label: hit.label,
    lat: hit.lat,
    lng: hit.lng,
    subtitle: hit.subtitle,
  };
}

export function SearchPanel() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [pending, startTransition] = useTransition();
  const listRef = useRef<HTMLDivElement>(null);

  const selectionMode = useRideComposer((s) => s.selectionMode);
  const step = useRideComposer((s) => s.step);
  const recent = useRideComposer((s) => s.recent);
  const savedPlaces = useRideComposer((s) => s.savedPlaces);
  const searchHistory = useRideComposer((s) => s.searchHistory);
  const setPickup = useRideComposer((s) => s.setPickup);
  const setDestination = useRideComposer((s) => s.setDestination);
  const addStop = useRideComposer((s) => s.addStop);
  const setSelectionMode = useRideComposer((s) => s.setSelectionMode);
  const savePlace = useRideComposer((s) => s.savePlace);
  const pushSearchHistory = useRideComposer((s) => s.pushSearchHistory);

  useEffect(() => {
    if (!q.trim()) {
      setHits([]);
      return;
    }
    const t = window.setTimeout(() => {
      startTransition(() => {
        void searchPlaces(q)
          .then(setHits)
          .catch(() => setHits([]));
      });
    }, 220);
    return () => window.clearTimeout(t);
  }, [q]);

  const mode =
    selectionMode ??
    (step === "destination"
      ? "destination"
      : step === "stops"
        ? "stop"
        : "pickup");

  const browseItems = useMemo(() => {
    if (q.trim()) return [];
    const seen = new Set<string>();
    const out: Array<{ place: MapPlace; group: string }> = [];
    const push = (place: MapPlace, group: string) => {
      const key = `${place.lat.toFixed(4)}:${place.lng.toFixed(4)}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ place, group });
    };
    savedPlaces.forEach((p) => push(p, "Saved"));
    searchHistory.slice(0, 4).forEach((p) => push(p, "History"));
    recent.slice(0, 4).forEach((p) => push(p, "Recent"));
    POPULAR_PLACES.forEach((p) => push(p, "Popular"));
    return out;
  }, [q, savedPlaces, searchHistory, recent]);

  const flatResults = useMemo(() => {
    if (q.trim()) return hits.map((h) => toPlace(h));
    return browseItems.map((b) => b.place);
  }, [q, hits, browseItems]);

  useEffect(() => {
    setActiveIdx(0);
  }, [q, open, hits.length, browseItems.length]);

  const apply = (place: MapPlace) => {
    pushSearchHistory(place);
    if (mode === "stop") addStop(place);
    else if (mode === "destination") setDestination(place);
    else setPickup(place);
    setQ("");
    setOpen(false);
  };

  const useCurrent = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      apply({
        id: `geo-${Date.now()}`,
        label: "Current location",
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        subtitle: "GPS",
      });
    });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) setOpen(true);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, Math.max(0, flatResults.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const place = flatResults[activeIdx];
      if (place) apply(place);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const placeholder =
    mode === "destination"
      ? "Where to?"
      : mode === "stop"
        ? "Add a stop…"
        : "Search pickup…";

  return (
    <motion.div
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 28 }}
      className="absolute left-3 right-[4.75rem] top-3 z-30 max-w-lg sm:left-4 sm:right-24 sm:top-4"
    >
      <div className="overflow-hidden rounded-[26px] border border-white/10 bg-[var(--ml-glass)] shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
        <div className="flex items-center gap-2 px-3.5 py-3">
          <Search className="size-4 shrink-0 text-[var(--ml-glow)]" />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            aria-label="Search places"
            aria-autocomplete="list"
            className="text-[15px]"
          />
          <button
            type="button"
            aria-label="Voice search (coming soon)"
            className="flex size-9 items-center justify-center rounded-xl text-white/40 transition hover:bg-white/8 hover:text-white/70"
          >
            <Mic className="size-4" />
          </button>
          {q ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQ("")}
              className="flex size-9 items-center justify-center rounded-xl text-white/45 transition hover:bg-white/8 hover:text-white"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>

        <AnimatePresence>
          {open ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="overflow-hidden border-t border-white/8"
            >
              <div
                ref={listRef}
                className="max-h-[min(52vh,360px)] overflow-y-auto"
              >
                <button
                  type="button"
                  onClick={useCurrent}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.04]"
                >
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[var(--ml-accent)]/12 text-[var(--ml-accent)]">
                    <LocateFixed className="size-4" />
                  </span>
                  <span>
                    <span className="block text-sm text-white">
                      Current location
                    </span>
                    <span className="text-xs text-white/45">
                      Use GPS position
                    </span>
                  </span>
                </button>

                {!q.trim() ? (
                  <>
                    {savedPlaces.length > 0 ? (
                      <SectionLabel icon={<Heart className="size-3" />}>
                        Saved places
                      </SectionLabel>
                    ) : null}
                    {browseItems
                      .filter((b) => b.group === "Saved")
                      .map(({ place }) => (
                        <ResultRow
                          key={`saved-${place.id}`}
                          place={place}
                          active={isActive(flatResults, activeIdx, place)}
                          onSelect={() => apply(place)}
                          badge="Saved"
                        />
                      ))}

                    {searchHistory.length > 0 ? (
                      <SectionLabel icon={<Clock3 className="size-3" />}>
                        Search history
                      </SectionLabel>
                    ) : null}
                    {browseItems
                      .filter((b) => b.group === "History")
                      .slice(0, 4)
                      .map(({ place }) => (
                        <ResultRow
                          key={`hist-${place.id}`}
                          place={place}
                          active={isActive(flatResults, activeIdx, place)}
                          onSelect={() => apply(place)}
                          badge="History"
                        />
                      ))}

                    {recent.length > 0 ? (
                      <SectionLabel icon={<Bookmark className="size-3" />}>
                        Recent locations
                      </SectionLabel>
                    ) : null}
                    {browseItems
                      .filter((b) => b.group === "Recent")
                      .slice(0, 4)
                      .map(({ place }) => (
                        <ResultRow
                          key={`recent-${place.id}`}
                          place={place}
                          active={isActive(flatResults, activeIdx, place)}
                          onSelect={() => apply(place)}
                          badge="Recent"
                        />
                      ))}

                    <SectionLabel icon={<Star className="size-3" />}>
                      Popular places
                    </SectionLabel>
                    {browseItems
                      .filter((b) => b.group === "Popular")
                      .map(({ place }) => (
                        <ResultRow
                          key={`pop-${place.id}`}
                          place={place}
                          active={isActive(flatResults, activeIdx, place)}
                          onSelect={() => apply(place)}
                          onSave={() => savePlace(place)}
                          badge="Popular"
                        />
                      ))}
                  </>
                ) : null}

                {pending ? (
                  <div className="space-y-2 px-4 py-3">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-4/5" />
                    <Skeleton className="h-10 w-3/5" />
                  </div>
                ) : null}

                {q.trim()
                  ? hits.map((hit, idx) => {
                      const place = toPlace(hit);
                      return (
                        <ResultRow
                          key={hit.id}
                          place={place}
                          active={activeIdx === idx}
                          onSelect={() => apply(place)}
                          onSave={() => savePlace(place)}
                          badge="Place"
                        />
                      );
                    })
                  : null}

                {q && !pending && hits.length === 0 ? (
                  <EmptyState
                    title="No matches"
                    description="Try another name, or tap the map to drop a pin."
                    actionLabel="Use map pin"
                    onAction={() => setOpen(false)}
                  />
                ) : null}

                <div className="flex flex-wrap gap-2 border-t border-white/8 p-3">
                  {(
                    [
                      ["pickup", "Pickup"],
                      ["destination", "Destination"],
                      ["stop", "Stop"],
                    ] as const
                  ).map(([m, label]) => (
                    <Button
                      key={m}
                      size="sm"
                      variant={mode === m ? "primary" : "glass"}
                      onClick={() => setSelectionMode(m)}
                      className="rounded-full px-3.5"
                    >
                      {label}
                    </Button>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function isActive(list: MapPlace[], idx: number, place: MapPlace) {
  const active = list[idx];
  return Boolean(active && active.id === place.id);
}

function SectionLabel({
  children,
  icon,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-1.5 px-4 pb-1 pt-2 text-[10px] font-medium uppercase tracking-[0.14em] text-white/35">
      {icon}
      {children}
    </div>
  );
}

function ResultRow({
  place,
  active,
  onSelect,
  onSave,
  badge,
}: {
  place: MapPlace;
  active?: boolean;
  onSelect: () => void;
  onSave?: () => void;
  badge: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex w-full items-center gap-1 px-2 ${
        active ? "bg-white/[0.06]" : ""
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl px-2 py-3 text-left transition hover:bg-white/[0.04]"
      >
        <span className="min-w-0">
          <span className="block truncate text-sm text-white">
            {place.label}
          </span>
          {place.subtitle ? (
            <span className="text-xs text-white/40">{place.subtitle}</span>
          ) : null}
        </span>
        <Badge tone="muted">{badge}</Badge>
      </button>
      {onSave ? (
        <button
          type="button"
          aria-label={`Save ${place.label}`}
          onClick={(e) => {
            e.stopPropagation();
            onSave();
          }}
          className="mr-2 flex size-8 shrink-0 items-center justify-center rounded-lg text-white/35 transition hover:bg-white/8 hover:text-[var(--ml-accent)]"
        >
          <Heart className="size-3.5" />
        </button>
      ) : null}
    </motion.div>
  );
}
