"use client";

import { useEffect } from "react";

import { useMapInstance } from "../map-context";
import { useRideComposer } from "../ride-composer-store";
import { useCorridorHints } from "./corridor-layer";
import { DriverDashboard } from "./driver-dashboard";
import { useLiveRouteLayer } from "./live-route-layer";
import { LiveNotifications } from "./live-notifications";
import { PassengerDashboard } from "./passenger-dashboard";
import { useRealtimeStore } from "./realtime-store";
import { useDriverSimulator } from "./use-driver-sim";
import { useLiveVehicleMarker } from "./use-live-vehicle";
import { useTrackingSocket } from "./use-tracking-socket";

const EMPTY_COORDS: [number, number][] = [];

export function RealtimeOverlay() {
  const map = useMapInstance();
  const role = useRealtimeStore((s) => s.role);
  const setRole = useRealtimeStore((s) => s.setRole);
  const connected = useRealtimeStore((s) => s.connected);
  const driverLocation = useRealtimeStore((s) => s.driverLocation);
  const passengerLocation = useRealtimeStore((s) => s.passengerLocation);
  const selectedMatch = useRealtimeStore((s) => s.selectedMatch);
  const passengerSearch = useRealtimeStore((s) => s.passengerSearch);
  const registerPublishedRide = useRealtimeStore((s) => s.registerPublishedRide);
  const activeRideId = useRealtimeStore((s) => s.activeRideId);
  const activeRide = useRealtimeStore((s) => s.activeRide);
  const refreshRide = useRealtimeStore((s) => s.refreshRide);

  const publishedRide = useRideComposer((s) => s.publishedRide);
  const liveCoords = (activeRide?.coordinates ?? EMPTY_COORDS) as [
    number,
    number,
  ][];

  useTrackingSocket(role !== "compose");
  useDriverSimulator(role === "driver" && Boolean(activeRideId));

  useLiveVehicleMarker({
    map,
    location: driverLocation,
    kind: "driver",
    visible: role !== "compose",
  });
  useLiveVehicleMarker({
    map,
    location: passengerLocation,
    kind: "passenger",
    visible: role === "passenger" && Boolean(passengerLocation),
  });

  useCorridorHints({
    map,
    match: selectedMatch,
    passengerPickup: passengerSearch.pickup,
    passengerDest: passengerSearch.destination,
  });

  useLiveRouteLayer({
    map,
    coordinates: role === "compose" ? [] : liveCoords,
    fit: role !== "compose" && liveCoords.length > 2,
    fitKey: activeRideId,
  });

  // Load full ride geometry when passenger selects a match
  useEffect(() => {
    if (role !== "passenger" || !selectedMatch?.rideId) return;
    void refreshRide(selectedMatch.rideId);
  }, [role, selectedMatch?.rideId, refreshRide]);

  // Auto-register Phase 3 publishes into the live engine (once per rideId)
  useEffect(() => {
    if (!publishedRide?.rideId) return;
    if (activeRideId === publishedRide.rideId) return;
    void registerPublishedRide(
      publishedRide as unknown as Record<string, unknown>,
    );
  }, [publishedRide, registerPublishedRide, activeRideId]);

  useEffect(() => {
    if (role === "driver" && activeRideId) {
      void refreshRide(activeRideId);
    }
  }, [role, activeRideId, refreshRide]);

  return (
    <>
      <RoleBar role={role} connected={connected} onRole={setRole} />
      <LiveNotifications />
      {role === "driver" ? <DriverDashboard /> : null}
      {role === "passenger" ? <PassengerDashboard /> : null}
    </>
  );
}

function RoleBar({
  role,
  connected,
  onRole,
}: {
  role: "compose" | "driver" | "passenger";
  connected: boolean;
  onRole: (r: "compose" | "driver" | "passenger") => void;
}) {
  return (
    <div className="pointer-events-auto absolute left-1/2 top-[5.35rem] z-[35] -translate-x-1/2 sm:top-[5.5rem]">
      <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[var(--ml-glass)] p-1 shadow-xl backdrop-blur-2xl">
        {(
          [
            ["compose", "Compose"],
            ["driver", "Driver"],
            ["passenger", "Passenger"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => onRole(id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              role === id
                ? "bg-[var(--ml-accent)] text-black"
                : "text-white/60 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
        {role !== "compose" ? (
          <span
            className={`mx-1 size-1.5 rounded-full ${
              connected ? "bg-[var(--ml-success)]" : "bg-white/25"
            }`}
            title={connected ? "WebSocket connected" : "Connecting…"}
          />
        ) : null}
      </div>
    </div>
  );
}
