"use client";

import { motion } from "framer-motion";
import {
  Check,
  Navigation,
  PauseCircle,
  Play,
  Square,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Badge, Button, Loader } from "../ui";
import { useRealtimeStore } from "./realtime-store";

function fmtEta(seconds?: number | null) {
  if (seconds == null) return "—";
  const m = Math.round(seconds / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

export function DriverDashboard() {
  const ride = useRealtimeStore((s) => s.activeRide);
  const requests = useRealtimeStore((s) => s.requests);
  const loc = useRealtimeStore((s) => s.driverLocation);
  const simRunning = useRealtimeStore((s) => s.simRunning);
  const connected = useRealtimeStore((s) => s.connected);
  const acceptRequest = useRealtimeStore((s) => s.acceptRequest);
  const rejectRequest = useRealtimeStore((s) => s.rejectRequest);
  const driverAction = useRealtimeStore((s) => s.driverAction);
  const refreshRequests = useRealtimeStore((s) => s.refreshRequests);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    void refreshRequests();
    const t = window.setInterval(() => void refreshRequests(), 4000);
    return () => window.clearInterval(t);
  }, [refreshRequests, ride?.rideId]);

  if (!ride) {
    return (
      <Panel>
        <p className="text-sm text-white/55">
          Publish a ride in Compose mode to open the driver cockpit.
        </p>
      </Panel>
    );
  }

  const seats = ride.remainingSeats ?? 0;
  const pax = ride.passengers?.length ?? 0;

  return (
    <Panel>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-[0.14em] text-white/40">
            Driver dashboard
          </div>
          <div className="text-sm font-semibold text-white">
            {ride.summary ?? ride.rideId}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge tone={connected ? "success" : "muted"}>
            {connected ? "Live" : "Offline WS"}
          </Badge>
          <Badge tone={simRunning ? "accent" : "muted"}>
            {simRunning ? "GPS sim" : "Idle GPS"}
          </Badge>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-3 gap-2 rounded-2xl border border-white/8 bg-black/30 p-2.5 text-center">
        <Stat label="Seats" value={String(seats)} />
        <Stat label="Pax" value={String(pax)} />
        <Stat
          label="ETA"
          value={fmtEta(loc?.eta?.remainingSeconds)}
        />
      </div>

      <div className="mb-3 space-y-1 text-xs text-white/55">
        <div>
          Status:{" "}
          <span className="capitalize text-white/85">
            {String(ride.status).replace(/_/g, " ")}
          </span>
        </div>
        <div>
          Speed:{" "}
          {loc
            ? `${Math.round((loc.speedMps || 0) * 3.6)} km/h`
            : "—"}
          {loc?.idle ? " · idle" : ""}
          {loc && !loc.online ? " · offline" : ""}
        </div>
        <div>
          Progress:{" "}
          {loc?.progress != null
            ? `${Math.round(loc.progress * 100)}%`
            : "—"}
          {loc?.eta?.trafficDelaySeconds
            ? ` · +${Math.round(loc.eta.trafficDelaySeconds / 60)}m traffic`
            : ""}
        </div>
      </div>

      {requests.length > 0 ? (
        <div className="mb-3 space-y-2">
          <div className="text-[10px] uppercase tracking-[0.14em] text-[var(--ml-glow)]">
            Ride requests
          </div>
          {requests.map((req) => (
            <RequestCard
              key={req.requestId}
              req={req}
              busy={busy === req.requestId}
              onAccept={async () => {
                setBusy(req.requestId);
                try {
                  await acceptRequest(req.requestId);
                } finally {
                  setBusy(null);
                }
              }}
              onReject={async () => {
                setBusy(req.requestId);
                try {
                  await rejectRequest(req.requestId);
                } finally {
                  setBusy(null);
                }
              }}
            />
          ))}
        </div>
      ) : (
        <div className="mb-3 rounded-2xl border border-dashed border-white/10 px-3 py-2 text-xs text-white/40">
          Waiting for corridor-matched passengers…
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button
          size="sm"
          variant="glass"
          onClick={() => void driverAction("start_arriving")}
        >
          <Navigation className="size-3.5" />
          Arriving
        </Button>
        <Button
          size="sm"
          variant="glass"
          onClick={() => void driverAction("pickup_passenger")}
        >
          <Users className="size-3.5" />
          Picked up
        </Button>
        <Button
          size="sm"
          variant="glass"
          onClick={() => void driverAction("start_trip")}
        >
          <Play className="size-3.5" />
          Start trip
        </Button>
        <Button
          size="sm"
          variant="glass"
          onClick={() => void driverAction("complete_stop")}
        >
          <Check className="size-3.5" />
          Complete stop
        </Button>
        <Button
          size="sm"
          variant="primary"
          className="col-span-2"
          onClick={() => void driverAction("end_ride")}
        >
          <Square className="size-3.5" />
          End ride
        </Button>
      </div>
    </Panel>
  );
}

function RequestCard({
  req,
  busy,
  onAccept,
  onReject,
}: {
  req: {
    requestId: string;
    passenger: { name?: string; rating?: number };
    pickup: { label?: string };
    destination: { label?: string };
    score?: number | null;
    ttlSeconds: number;
    expiresAt: number;
  };
  busy: boolean;
  onAccept: () => void;
  onReject: () => void;
}) {
  const [left, setLeft] = useState(
    Math.max(0, Math.ceil(req.expiresAt - Date.now() / 1000)),
  );

  useEffect(() => {
    const t = window.setInterval(() => {
      setLeft(Math.max(0, Math.ceil(req.expiresAt - Date.now() / 1000)));
    }, 500);
    return () => window.clearInterval(t);
  }, [req.expiresAt]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-[var(--ml-accent)]/25 bg-[var(--ml-accent)]/8 p-3"
    >
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm text-white">
          {req.passenger.name ?? "Passenger"}
        </span>
        <Badge tone="accent">{req.score ?? "—"} match</Badge>
      </div>
      <div className="text-[11px] text-white/50">
        {req.pickup.label ?? "Pickup"} → {req.destination.label ?? "Dropoff"}
      </div>
      <div className="mt-1 flex items-center gap-1 text-[11px] text-white/40">
        <PauseCircle className="size-3" />
        Expires in {left}s
      </div>
      <div className="mt-2 flex gap-2">
        <Button
          size="sm"
          className="flex-1"
          disabled={busy || left <= 0}
          onClick={onAccept}
        >
          {busy ? <Loader /> : <Check className="size-3.5" />}
          Accept
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={busy}
          onClick={onReject}
          className="text-[var(--ml-danger)]"
        >
          <X className="size-3.5" />
          Reject
        </Button>
      </div>
    </motion.div>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="pointer-events-auto absolute bottom-[min(12vh,96px)] left-2 right-2 z-30 mx-auto max-h-[min(52vh,480px)] max-w-md overflow-y-auto rounded-[28px] border border-white/10 bg-[var(--ml-glass)] p-4 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-2xl sm:left-auto sm:right-3 sm:bottom-24">
      {children}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.12em] text-white/35">
        {label}
      </div>
      <div className="text-sm font-semibold text-white">{value}</div>
    </div>
  );
}
