"use client";

import { AnimatePresence, motion, useDragControls } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  MapPin,
  Navigation2,
  Plus,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

import { MAX_STOPS, RIDE_STEPS } from "./constants";
import { estimateFarePkr, useRideComposer } from "./ride-composer-store";
import type {
  AcPreference,
  MusicPreference,
  RideStep,
  RideType,
  VehicleType,
} from "./types";
import { Badge, Button, Input, Loader, Skeleton, useToastStore } from "./ui";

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

function fmtEta(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

const STEP_TITLE: Record<RideStep, string> = {
  pickup: "Select pickup",
  destination: "Select destination",
  route: "Review route",
  stops: "Optional stops",
  details: "Ride details",
  publish: "Publish ride",
  success: "Ride published",
};

export function BottomSheet() {
  const [expanded, setExpanded] = useState(true);
  const dragControls = useDragControls();
  const toast = useToastStore((s) => s.push);

  const step = useRideComposer((s) => s.step);
  const pickup = useRideComposer((s) => s.pickup);
  const destination = useRideComposer((s) => s.destination);
  const stops = useRideComposer((s) => s.stops);
  const route = useRideComposer((s) => s.route);
  const routing = useRideComposer((s) => s.routing);
  const routeError = useRideComposer((s) => s.routeError);
  const details = useRideComposer((s) => s.details);
  const issues = useRideComposer((s) => s.issues);
  const publishing = useRideComposer((s) => s.publishing);
  const publishError = useRideComposer((s) => s.publishError);
  const publishedRide = useRideComposer((s) => s.publishedRide);

  const setSelectionMode = useRideComposer((s) => s.setSelectionMode);
  const setStep = useRideComposer((s) => s.setStep);
  const goNext = useRideComposer((s) => s.goNext);
  const goBack = useRideComposer((s) => s.goBack);
  const setDetails = useRideComposer((s) => s.setDetails);
  const removeStop = useRideComposer((s) => s.removeStop);
  const reorderStops = useRideComposer((s) => s.reorderStops);
  const setPickup = useRideComposer((s) => s.setPickup);
  const setDestination = useRideComposer((s) => s.setDestination);
  const publish = useRideComposer((s) => s.publish);
  const resetDraft = useRideComposer((s) => s.resetDraft);

  const fare = useMemo(() => {
    if (!route) return null;
    return (
      details.pricePkr ??
      estimateFarePkr(route.distanceMeters, details.seatsAvailable)
    );
  }, [route, details.pricePkr, details.seatsAvailable]);

  const progressIdx = Math.max(
    0,
    RIDE_STEPS.findIndex((s) => s.id === (step === "success" ? "publish" : step)),
  );

  const onPublish = async () => {
    const ride = await publish();
    if (ride) {
      toast({
        title: "Ride published",
        description: ride.summary,
        tone: "success",
      });
    } else {
      toast({
        title: "Could not publish",
        description: "Fix the highlighted fields and try again.",
        tone: "danger",
      });
    }
  };

  return (
    <motion.div
      drag="y"
      dragControls={dragControls}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 220 }}
      dragElastic={0.12}
      onDragEnd={(_, info) => {
        if (info.offset.y > 80 || info.velocity.y > 400) setExpanded(false);
        if (info.offset.y < -40 || info.velocity.y < -400) setExpanded(true);
      }}
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 28 }}
      className="pointer-events-auto absolute inset-x-2 bottom-2 z-30 mx-auto max-w-xl sm:inset-x-3 sm:bottom-3"
    >
      <div className="overflow-hidden rounded-[30px] border border-white/10 bg-[var(--ml-glass)] shadow-[0_24px_70px_rgba(0,0,0,0.55)] backdrop-blur-2xl">
        <button
          type="button"
          aria-label={expanded ? "Collapse sheet" : "Expand sheet"}
          onPointerDown={(e) => dragControls.start(e)}
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full cursor-grab flex-col items-center active:cursor-grabbing"
        >
          <div className="mt-3 h-1.5 w-12 rounded-full bg-white/20">
            <div className="ml-sheet-handle h-full w-full rounded-full" />
          </div>
          <div className="flex w-full items-center justify-between px-5 pb-2 pt-3">
            <div className="text-left">
              <div className="text-[11px] uppercase tracking-[0.14em] text-white/40">
                Step {Math.min(progressIdx + 1, 6)} of 6
              </div>
              <div className="text-sm font-semibold text-white">
                {STEP_TITLE[step]}
              </div>
            </div>
            <motion.span
              animate={{ rotate: expanded ? 180 : 0 }}
              className="flex size-9 items-center justify-center rounded-xl bg-white/6 text-white/60"
            >
              <ChevronUp className="size-4" />
            </motion.span>
          </div>
        </button>

        <div className="flex gap-1 px-5 pb-3">
          {RIDE_STEPS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={s.label}
              onClick={() => {
                if (i <= progressIdx || (pickup && i === 1) || (route && i <= 3)) {
                  setStep(s.id);
                }
              }}
              className={`h-1 flex-1 rounded-full transition ${
                i <= progressIdx
                  ? "bg-[var(--ml-accent)]"
                  : "bg-white/10"
              }`}
            />
          ))}
        </div>

        <AnimatePresence initial={false}>
          {expanded ? (
            <motion.div
              key="body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
              className="overflow-hidden"
            >
              <div className="max-h-[min(58vh,520px)] space-y-3.5 overflow-y-auto px-5 pb-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3.5"
                  >
                    {step === "pickup" ? (
                      <PickupStep
                        pickup={pickup}
                        onSelect={() => setSelectionMode("pickup")}
                        onClear={() => setPickup(null)}
                      />
                    ) : null}

                    {step === "destination" ? (
                      <DestinationStep
                        destination={destination}
                        onSelect={() => setSelectionMode("destination")}
                        onClear={() => setDestination(null)}
                      />
                    ) : null}

                    {step === "route" ? (
                      <RouteStep
                        pickup={pickup?.label}
                        destination={destination?.label}
                        route={route}
                        routing={routing}
                        routeError={routeError}
                        fare={fare}
                      />
                    ) : null}

                    {step === "stops" ? (
                      <StopsStep
                        stops={stops}
                        routing={routing}
                        route={route}
                        onAdd={() => {
                          setStep("stops");
                          setSelectionMode("stop");
                        }}
                        onRemove={removeStop}
                        onReorder={reorderStops}
                      />
                    ) : null}

                    {step === "details" ? (
                      <DetailsStep
                        details={details}
                        setDetails={setDetails}
                        suggestedFare={
                          route
                            ? estimateFarePkr(
                                route.distanceMeters,
                                details.seatsAvailable,
                              )
                            : null
                        }
                        eta={route?.etaIso}
                      />
                    ) : null}

                    {step === "publish" ? (
                      <PublishStep
                        pickup={pickup?.label}
                        destination={destination?.label}
                        stops={stops.length}
                        route={route}
                        details={details}
                        fare={fare}
                      />
                    ) : null}

                    {step === "success" && publishedRide ? (
                      <SuccessStep
                        ride={publishedRide}
                        onNew={() => resetDraft()}
                      />
                    ) : null}
                  </motion.div>
                </AnimatePresence>

                {issues.length > 0 && step !== "success" ? (
                  <div className="rounded-2xl border border-[var(--ml-danger)]/25 bg-[var(--ml-danger)]/10 px-3 py-2 text-xs text-[var(--ml-danger)]">
                    {issues[0]?.message}
                  </div>
                ) : null}

                {publishError ? (
                  <div className="rounded-2xl border border-[var(--ml-danger)]/25 bg-[var(--ml-danger)]/10 px-3 py-2 text-xs text-[var(--ml-danger)]">
                    {publishError}
                  </div>
                ) : null}

                {step !== "success" ? (
                  <div className="flex gap-2 pt-1">
                    {step !== "pickup" ? (
                      <Button
                        variant="glass"
                        size="lg"
                        onClick={goBack}
                        className="shrink-0"
                        aria-label="Back"
                      >
                        <ChevronLeft className="size-4" />
                      </Button>
                    ) : null}

                    {step === "publish" ? (
                      <Button
                        size="lg"
                        disabled={!pickup || !destination || !route || publishing}
                        onClick={() => void onPublish()}
                        className="w-full"
                      >
                        {publishing ? (
                          <>
                            <Loader />
                            Publishing…
                          </>
                        ) : (
                          "Publish Ride"
                        )}
                      </Button>
                    ) : (
                      <Button
                        size="lg"
                        disabled={
                          (step === "pickup" && !pickup) ||
                          (step === "destination" && !destination) ||
                          ((step === "route" || step === "stops") &&
                            (!route || routing))
                        }
                        onClick={goNext}
                        className="w-full"
                      >
                        Continue
                        <ChevronRight className="size-4" />
                      </Button>
                    )}
                  </div>
                ) : null}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="collapsed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center justify-between px-5 pb-4"
            >
              <div className="text-xs text-white/50">
                {route
                  ? `${fmtDistance(route.distanceMeters)} · ${fmtDuration(route.durationSeconds)}`
                  : STEP_TITLE[step]}
              </div>
              <Badge tone="accent">
                {fare != null ? `Rs ${fare.toLocaleString()}` : "Draft"}
              </Badge>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function PickupStep({
  pickup,
  onSelect,
  onClear,
}: {
  pickup: { label: string } | null;
  onSelect: () => void;
  onClear: () => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-white/50">
        Use search, GPS, tap the map, or drag the marker.
      </p>
      <PlaceRow
        icon={<MapPin className="size-4 text-[var(--ml-accent)]" />}
        label="Pickup"
        value={pickup?.label}
        placeholder="Tap to select pickup"
        onSelect={onSelect}
        onClear={pickup ? onClear : undefined}
      />
      <div className="flex flex-wrap gap-2">
        <Badge tone="muted">GPS</Badge>
        <Badge tone="muted">Search</Badge>
        <Badge tone="muted">Map tap</Badge>
        <Badge tone="muted">Drag pin</Badge>
      </div>
    </div>
  );
}

function DestinationStep({
  destination,
  onSelect,
  onClear,
}: {
  destination: { label: string } | null;
  onSelect: () => void;
  onClear: () => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-white/50">
        Choose where you&apos;re headed — route calculates automatically.
      </p>
      <PlaceRow
        icon={<Navigation2 className="size-4 text-[var(--ml-success)]" />}
        label="Destination"
        value={destination?.label}
        placeholder="Tap to select destination"
        onSelect={onSelect}
        onClear={destination ? onClear : undefined}
      />
    </div>
  );
}

function RouteStep({
  pickup,
  destination,
  route,
  routing,
  routeError,
  fare,
}: {
  pickup?: string;
  destination?: string;
  route: {
    distanceMeters: number;
    durationSeconds: number;
    etaIso: string;
    alternatives?: unknown[];
  } | null;
  routing: boolean;
  routeError: string | null;
  fare: number | null;
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-white/6 bg-white/[0.03] px-3 py-2.5 text-sm text-white">
        <div className="truncate text-white/90">{pickup ?? "—"}</div>
        <div className="my-1 text-[10px] uppercase tracking-[0.14em] text-white/35">
          to
        </div>
        <div className="truncate text-white/90">{destination ?? "—"}</div>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/6 bg-black/35 p-3">
        {routing ? (
          <>
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </>
        ) : (
          <>
            <Stat
              label="Distance"
              value={route ? fmtDistance(route.distanceMeters) : "—"}
            />
            <Stat
              label="Duration"
              value={route ? fmtDuration(route.durationSeconds) : "—"}
            />
            <Stat label="ETA" value={route ? fmtEta(route.etaIso) : "—"} />
          </>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="text-xs text-white/45">
          {route?.alternatives?.length
            ? `${route.alternatives.length} alternatives`
            : "Best route · alternatives soon"}
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-[0.14em] text-white/40">
            Est. fare
          </div>
          <div className="text-lg font-semibold text-[var(--ml-accent)]">
            {fare != null ? `Rs ${fare.toLocaleString()}` : "—"}
          </div>
        </div>
      </div>

      {routeError ? (
        <div className="rounded-2xl border border-[var(--ml-danger)]/25 bg-[var(--ml-danger)]/10 px-3 py-2 text-xs text-[var(--ml-danger)]">
          {routeError}
        </div>
      ) : null}
    </div>
  );
}

function StopsStep({
  stops,
  routing,
  route,
  onAdd,
  onRemove,
  onReorder,
}: {
  stops: Array<{ id: string; label: string }>;
  routing: boolean;
  route: { distanceMeters: number; durationSeconds: number } | null;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onReorder: (from: number, to: number) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-white/50">
        Add stops like Google Maps. Long-press the map or drag numbered pins.
      </p>

      {stops.map((stop, idx) => (
        <div
          key={stop.id}
          className="flex items-center gap-2 rounded-2xl border border-white/6 bg-white/[0.03] px-2 py-2"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--ml-glow)] text-[11px] font-bold text-black">
            {idx + 1}
          </span>
          <div className="min-w-0 flex-1 truncate text-sm text-white">
            {stop.label}
          </div>
          <div className="flex shrink-0 gap-0.5">
            <button
              type="button"
              aria-label="Move stop up"
              disabled={idx === 0}
              onClick={() => onReorder(idx, idx - 1)}
              className="rounded-lg p-1.5 text-white/35 hover:bg-white/8 hover:text-white disabled:opacity-30"
            >
              <ArrowUp className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label="Move stop down"
              disabled={idx >= stops.length - 1}
              onClick={() => onReorder(idx, idx + 1)}
              className="rounded-lg p-1.5 text-white/35 hover:bg-white/8 hover:text-white disabled:opacity-30"
            >
              <ArrowDown className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Remove stop ${idx + 1}`}
              onClick={() => onRemove(stop.id)}
              className="rounded-lg p-1.5 text-white/35 hover:bg-white/8 hover:text-[var(--ml-danger)]"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </div>
      ))}

      <Button
        variant="ghost"
        size="sm"
        onClick={onAdd}
        disabled={stops.length >= MAX_STOPS}
        className="w-full justify-center rounded-2xl border border-dashed border-white/15 text-[var(--ml-glow)]"
      >
        <Plus className="size-4" />
        Add Stop{stops.length ? ` (${stops.length}/${MAX_STOPS})` : ""}
      </Button>

      <div className="grid grid-cols-2 gap-2 text-xs text-white/45">
        <span>
          Route{" "}
          {routing
            ? "updating…"
            : route
              ? fmtDistance(route.distanceMeters)
              : "—"}
        </span>
        <span className="text-right">
          {route ? fmtDuration(route.durationSeconds) : ""}
        </span>
      </div>
    </div>
  );
}

function DetailsStep({
  details,
  setDetails,
  suggestedFare,
  eta,
}: {
  details: import("./types").RideDetails;
  setDetails: (p: Partial<import("./types").RideDetails>) => void;
  suggestedFare: number | null;
  eta?: string;
}) {
  return (
    <div className="space-y-3">
      <Field label="Ride type">
        <Segmented
          value={details.rideType}
          options={[
            ["one_time", "One time"],
            ["daily", "Daily"],
            ["weekly", "Weekly"],
            ["monthly", "Monthly"],
          ]}
          onChange={(v) => setDetails({ rideType: v as RideType })}
        />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Seats">
          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="glass"
              className="size-8 rounded-full"
              onClick={() =>
                setDetails({
                  seatsAvailable: Math.max(1, details.seatsAvailable - 1),
                })
              }
            >
              −
            </Button>
            <span className="w-6 text-center text-white">
              {details.seatsAvailable}
            </span>
            <Button
              size="icon"
              variant="glass"
              className="size-8 rounded-full"
              onClick={() =>
                setDetails({
                  seatsAvailable: Math.min(6, details.seatsAvailable + 1),
                })
              }
            >
              +
            </Button>
          </div>
        </Field>
        <Field label="Vehicle">
          <select
            value={details.vehicleType}
            onChange={(e) =>
              setDetails({ vehicleType: e.target.value as VehicleType })
            }
            className="w-full rounded-xl border border-white/10 bg-black/40 px-2 py-2 text-sm text-white outline-none"
          >
            <option value="car">Car</option>
            <option value="suv">SUV</option>
            <option value="van">Van</option>
            <option value="bike">Bike</option>
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Price (PKR)">
          <Input
            type="number"
            min={0}
            placeholder={suggestedFare != null ? String(suggestedFare) : "Auto"}
            value={details.pricePkr ?? ""}
            onChange={(e) =>
              setDetails({
                pricePkr: e.target.value === "" ? null : Number(e.target.value),
              })
            }
            className="rounded-xl border border-white/10 bg-black/40 px-3 py-2"
          />
        </Field>
        <Field label="Departure">
          <Input
            type="datetime-local"
            value={details.departureAt}
            onChange={(e) => setDetails({ departureAt: e.target.value })}
            className="rounded-xl border border-white/10 bg-black/40 px-2 py-2 text-xs"
          />
        </Field>
      </div>

      {eta ? (
        <div className="text-xs text-white/45">
          Arrival estimate ~ {fmtEta(eta)}
        </div>
      ) : null}

      <Field label="AC">
        <Segmented
          value={details.ac}
          options={[
            ["ac", "AC"],
            ["non_ac", "Non AC"],
            ["either", "Either"],
          ]}
          onChange={(v) => setDetails({ ac: v as AcPreference })}
        />
      </Field>

      <Field label="Music">
        <Segmented
          value={details.music}
          options={[
            ["any", "Any"],
            ["soft", "Soft"],
            ["upbeat", "Upbeat"],
            ["none", "None"],
          ]}
          onChange={(v) => setDetails({ music: v as MusicPreference })}
        />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Toggle
          label="Luggage OK"
          checked={details.luggageOk}
          onChange={(v) => setDetails({ luggageOk: v })}
        />
        <Toggle
          label="Women only"
          checked={details.womenOnly}
          onChange={(v) => setDetails({ womenOnly: v })}
        />
        <Toggle
          label="Smoking"
          checked={details.smokingAllowed}
          onChange={(v) => setDetails({ smokingAllowed: v })}
        />
      </div>

      <Field label="Notes">
        <textarea
          value={details.notes}
          onChange={(e) => setDetails({ notes: e.target.value })}
          rows={2}
          placeholder="Meeting point, vehicle color…"
          className="w-full resize-none rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none placeholder:text-white/35"
        />
      </Field>
    </div>
  );
}

function PublishStep({
  pickup,
  destination,
  stops,
  route,
  details,
  fare,
}: {
  pickup?: string;
  destination?: string;
  stops: number;
  route: {
    distanceMeters: number;
    durationSeconds: number;
    etaIso: string;
  } | null;
  details: import("./types").RideDetails;
  fare: number | null;
}) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-white/50">
        Review your ride summary, then publish to the network.
      </p>
      <div className="space-y-2 rounded-2xl border border-white/6 bg-black/35 p-3 text-sm text-white/85">
        <Row k="From" v={pickup ?? "—"} />
        <Row k="To" v={destination ?? "—"} />
        <Row k="Stops" v={String(stops)} />
        <Row
          k="Distance"
          v={route ? fmtDistance(route.distanceMeters) : "—"}
        />
        <Row
          k="Duration"
          v={route ? fmtDuration(route.durationSeconds) : "—"}
        />
        <Row k="ETA" v={route ? fmtEta(route.etaIso) : "—"} />
        <Row k="Type" v={details.rideType.replace("_", " ")} />
        <Row k="Seats" v={String(details.seatsAvailable)} />
        <Row k="Vehicle" v={details.vehicleType.toUpperCase()} />
        <Row
          k="Price"
          v={fare != null ? `Rs ${fare.toLocaleString()}` : "—"}
        />
      </div>
    </div>
  );
}

function SuccessStep({
  ride,
  onNew,
}: {
  ride: import("./types").PublishedRide;
  onNew: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-2 text-center">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 280, damping: 18 }}
        className="flex size-16 items-center justify-center rounded-full bg-[var(--ml-success)]/15 text-[var(--ml-success)]"
      >
        <CheckCircle2 className="size-8" />
      </motion.div>
      <div>
        <div className="text-base font-semibold text-white">Ride live</div>
        <div className="mt-1 font-mono text-xs text-white/45">{ride.rideId}</div>
      </div>
      <p className="text-xs text-white/55">{ride.summary}</p>
      <Button size="lg" onClick={onNew} className="mt-2 w-full">
        Create another ride
      </Button>
    </div>
  );
}

function PlaceRow({
  icon,
  label,
  value,
  placeholder,
  onSelect,
  onClear,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  placeholder?: string;
  onSelect?: () => void;
  onClear?: () => void;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-white/6 bg-white/[0.03] px-3 py-2.5">
      <div className="mt-0.5">{icon}</div>
      <button
        type="button"
        className="min-w-0 flex-1 text-left"
        onClick={onSelect}
        disabled={!onSelect}
      >
        <div className="text-[10px] uppercase tracking-[0.14em] text-white/40">
          {label}
        </div>
        <div className="truncate text-sm text-white">
          {value ?? placeholder ?? "—"}
        </div>
      </button>
      {onClear ? (
        <button
          type="button"
          aria-label={`Clear ${label}`}
          onClick={onClear}
          className="mt-0.5 text-white/30 transition hover:text-[var(--ml-danger)]"
        >
          <Trash2 className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.12em] text-white/35">
        {label}
      </div>
      <div className="text-sm font-medium text-white">{value}</div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-[10px] uppercase tracking-[0.14em] text-white/40">
        {label}
      </div>
      {children}
    </div>
  );
}

function Segmented({
  value,
  options,
  onChange,
}: {
  value: string;
  options: Array<[string, string]>;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(([v, label]) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={`rounded-full px-3 py-1.5 text-xs transition ${
            value === v
              ? "bg-[var(--ml-accent)] text-black"
              : "bg-white/6 text-white/65 hover:bg-white/10"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`rounded-2xl border px-3 py-2.5 text-left text-xs transition ${
        checked
          ? "border-[var(--ml-accent)]/40 bg-[var(--ml-accent)]/10 text-white"
          : "border-white/8 bg-white/[0.03] text-white/55"
      }`}
    >
      {label}
    </button>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-white/40">{k}</span>
      <span className="max-w-[65%] truncate text-right capitalize">{v}</span>
    </div>
  );
}
