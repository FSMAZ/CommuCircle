"use client";

import { MapPin, Navigation2, Search, Sparkles } from "lucide-react";

import { useRideComposer } from "../ride-composer-store";
import { Badge, Button, Loader, Skeleton } from "../ui";
import { CORRIDOR_OPTIONS } from "./constants";
import { useRealtimeStore } from "./realtime-store";
import type { CorridorMeters, MatchResult } from "./types";

function fmtM(m: number) {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;
}

export function PassengerDashboard() {
  const corridor = useRealtimeStore((s) => s.corridorMeters);
  const setCorridor = useRealtimeStore((s) => s.setCorridor);
  const matches = useRealtimeStore((s) => s.matches);
  const selected = useRealtimeStore((s) => s.selectedMatch);
  const searching = useRealtimeStore((s) => s.searching);
  const searchError = useRealtimeStore((s) => s.searchError);
  const runMatchSearch = useRealtimeStore((s) => s.runMatchSearch);
  const selectMatch = useRealtimeStore((s) => s.selectMatch);
  const requestSelectedRide = useRealtimeStore((s) => s.requestSelectedRide);
  const requestBusy = useRealtimeStore((s) => s.requestBusy);
  const setPassengerPoint = useRealtimeStore((s) => s.setPassengerPoint);
  const passengerSearch = useRealtimeStore((s) => s.passengerSearch);
  const smartPickup = useRealtimeStore((s) => s.smartPickup);
  const smartDropoff = useRealtimeStore((s) => s.smartDropoff);
  const driverLoc = useRealtimeStore((s) => s.driverLocation);
  const activeRide = useRealtimeStore((s) => s.activeRide);
  const connected = useRealtimeStore((s) => s.connected);

  const composerPickup = useRideComposer((s) => s.pickup);
  const composerDest = useRideComposer((s) => s.destination);

  const syncFromComposer = () => {
    if (composerPickup) {
      setPassengerPoint("pickup", {
        lat: composerPickup.lat,
        lng: composerPickup.lng,
        label: composerPickup.label,
      });
    }
    if (composerDest) {
      setPassengerPoint("destination", {
        lat: composerDest.lat,
        lng: composerDest.lng,
        label: composerDest.label,
      });
    }
  };

  return (
    <div className="pointer-events-auto absolute bottom-[min(12vh,96px)] left-2 right-2 z-30 mx-auto max-h-[min(56vh,520px)] max-w-md overflow-y-auto rounded-[28px] border border-white/10 bg-[var(--ml-glass)] p-4 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-2xl sm:left-3 sm:right-auto sm:bottom-24">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-[0.14em] text-white/40">
            Passenger matching
          </div>
          <div className="text-sm font-semibold text-white">
            Route corridor search
          </div>
        </div>
        <Badge tone={connected ? "accent" : "muted"}>
          {connected ? "Live" : "WS…"}
        </Badge>
      </div>

      <div className="mb-3 space-y-2 text-xs">
        <Row
          icon={<MapPin className="size-3.5 text-[var(--ml-accent)]" />}
          label="Pickup"
          value={passengerSearch.pickup?.label ?? "Not set"}
        />
        <Row
          icon={<Navigation2 className="size-3.5 text-[var(--ml-success)]" />}
          label="Destination"
          value={passengerSearch.destination?.label ?? "Not set"}
        />
        <Button
          size="sm"
          variant="glass"
          className="w-full"
          onClick={syncFromComposer}
        >
          Use compose pickup / destination
        </Button>
      </div>

      <div className="mb-3">
        <div className="mb-1.5 text-[10px] uppercase tracking-[0.14em] text-white/40">
          Corridor
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CORRIDOR_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setCorridor(m as CorridorMeters)}
              className={`rounded-full px-3 py-1 text-xs transition ${
                corridor === m
                  ? "bg-[var(--ml-accent)] text-black"
                  : "bg-white/6 text-white/65"
              }`}
            >
              {m}m
            </button>
          ))}
        </div>
      </div>

      <Button
        size="lg"
        className="mb-3 w-full"
        disabled={searching}
        onClick={() => void runMatchSearch()}
      >
        {searching ? (
          <>
            <Loader />
            Matching route…
          </>
        ) : (
          <>
            <Search className="size-4" />
            Find rides on my route
          </>
        )}
      </Button>

      {searchError ? (
        <div className="mb-3 rounded-2xl border border-[var(--ml-danger)]/25 bg-[var(--ml-danger)]/10 px-3 py-2 text-xs text-[var(--ml-danger)]">
          {searchError}
        </div>
      ) : null}

      {searching ? (
        <div className="mb-3 space-y-2">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : null}

      <div className="mb-3 space-y-2">
        {matches.map((m) => (
          <MatchCard
            key={m.rideId}
            match={m}
            active={selected?.rideId === m.rideId}
            onSelect={() => selectMatch(m)}
          />
        ))}
      </div>

      {selected ? (
        <>
          <SmartList title="Smart pickup" items={smartPickup} />
          <SmartList title="Smart drop-off" items={smartDropoff} />

          <div className="mb-3 rounded-2xl border border-white/8 bg-black/30 p-3 text-xs text-white/60">
            <div className="mb-1 flex items-center justify-between">
              <span>Driver</span>
              <span className="text-white">
                {selected.driver.name} · ★ {selected.driver.rating}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Vehicle</span>
              <span className="text-white">{selected.driver.vehicle.label}</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span>Pickup walk</span>
              <span className="text-white">
                {fmtM(selected.pickup.distanceMeters)}
              </span>
            </div>
            {driverLoc && activeRide?.rideId === selected.rideId ? (
              <div className="mt-1 flex items-center justify-between">
                <span>Live ETA</span>
                <span className="text-[var(--ml-accent)]">
                  {driverLoc.eta
                    ? `${Math.round(driverLoc.eta.remainingSeconds / 60)} min`
                    : "—"}
                </span>
              </div>
            ) : null}
          </div>

          <Button
            size="lg"
            className="w-full"
            disabled={requestBusy}
            onClick={() => void requestSelectedRide()}
          >
            {requestBusy ? <Loader /> : null}
            Request seat · score {selected.score}
          </Button>
        </>
      ) : null}
    </div>
  );
}

function MatchCard({
  match,
  active,
  onSelect,
}: {
  match: MatchResult;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-2xl border px-3 py-2.5 text-left transition ${
        active
          ? "border-[var(--ml-accent)]/40 bg-[var(--ml-accent)]/10"
          : "border-white/8 bg-white/[0.03] hover:bg-white/[0.05]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-sm text-white">
          {match.summary ?? match.rideId}
        </span>
        <Badge tone="accent">{match.score}</Badge>
      </div>
      <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-white/45">
        <span>Pick {fmtM(match.pickup.distanceMeters)}</span>
        <span>Drop {fmtM(match.destination.distanceMeters)}</span>
        <span>{match.remainingSeats} seats</span>
      </div>
    </button>
  );
}

function SmartList({
  title,
  items,
}: {
  title: string;
  items: Array<{ id: string; label: string; kind: string; score: number; reason: string }>;
}) {
  if (!items.length) return null;
  return (
    <div className="mb-3">
      <div className="mb-1.5 flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-white/40">
        <Sparkles className="size-3 text-[var(--ml-glow)]" />
        {title}
      </div>
      <div className="space-y-1.5">
        {items.slice(0, 3).map((s) => (
          <div
            key={s.id}
            className="rounded-xl border border-white/6 bg-black/25 px-2.5 py-2 text-[11px]"
          >
            <div className="flex justify-between gap-2 text-white/85">
              <span className="truncate">{s.label}</span>
              <span className="text-white/40">{Math.round(s.score)}</span>
            </div>
            <div className="text-white/40">
              {s.kind.replace(/_/g, " ")} · {s.reason}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-white/6 bg-white/[0.03] px-2.5 py-2">
      {icon}
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-[0.12em] text-white/35">
          {label}
        </div>
        <div className="truncate text-white/85">{value}</div>
      </div>
    </div>
  );
}
