"use client";

import { useEffect, useRef } from "react";

import { bearingDeg } from "./interpolate";
import { useRealtimeStore } from "./realtime-store";

/**
 * Lab simulator: advances driver along published polyline with smooth GPS pushes.
 */
export function useDriverSimulator(enabled: boolean) {
  const activeRide = useRealtimeStore((s) => s.activeRide);
  const reportLocation = useRealtimeStore((s) => s.reportLocation);
  const setSimRunning = useRealtimeStore((s) => s.setSimRunning);
  const idxRef = useRef(0);

  useEffect(() => {
    if (!enabled || !activeRide?.coordinates || activeRide.coordinates.length < 2) {
      setSimRunning(false);
      return;
    }

    setSimRunning(true);
    idxRef.current = 0;
    const coords = activeRide.coordinates;

    const timer = window.setInterval(() => {
      const i = idxRef.current;
      if (i >= coords.length - 1) {
        idxRef.current = 0;
        return;
      }
      const [lng, lat] = coords[i];
      const [nlng, nlat] = coords[Math.min(i + 1, coords.length - 1)];
      const heading = bearingDeg(lat, lng, nlat, nlng);
      void reportLocation({ role: "driver", lat, lng, heading }).catch(
        () => undefined,
      );
      // Skip ahead proportionally for snappy lab demos
      idxRef.current = Math.min(coords.length - 1, i + Math.max(1, Math.floor(coords.length / 180)));
    }, 900);

    return () => {
      window.clearInterval(timer);
      setSimRunning(false);
    };
  }, [enabled, activeRide?.rideId, activeRide?.coordinates, reportLocation, setSimRunning]);
}
