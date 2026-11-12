import type { CorridorMeters } from "./types";

export const CORRIDOR_OPTIONS: CorridorMeters[] = [250, 500, 750, 1000];
export const DEFAULT_CORRIDOR: CorridorMeters = 500;

export const DRIVER_ID = "driver-lab";
export const PASSENGER_ID = "passenger-lab";

export const WS_PATH = "/v1/ws/tracking";

export function mapsWsUrl(): string {
  if (typeof window === "undefined") return "ws://localhost:8000";
  const env = process.env.NEXT_PUBLIC_MAPS_WS_URL;
  if (env) return env.replace(/\/$/, "");
  // Next rewrites don't proxy WS reliably — hit maps-api directly in lab.
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  if (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
  ) {
    return `${proto}//localhost:8000`;
  }
  return `${proto}//${window.location.host}`;
}
