import type {
  CorridorMeters,
  EngineRide,
  LiveLocation,
  MatchResult,
  RideRequest,
  SmartStop,
} from "./types";

const BASE = "/maps-api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Engine API ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function publishToEngine(ride: Record<string, unknown>) {
  return request<{ ok: boolean; ride: EngineRide }>("/v1/engine/rides", {
    method: "POST",
    body: JSON.stringify(ride),
  });
}

export async function listEngineRides() {
  return request<{ items: EngineRide[] }>("/v1/engine/rides");
}

export async function getEngineRide(rideId: string) {
  return request<EngineRide>(`/v1/engine/rides/${rideId}`);
}

export async function rideAction(
  rideId: string,
  action:
    | "start_arriving"
    | "pickup_passenger"
    | "start_trip"
    | "complete_stop"
    | "end_ride"
    | "cancel",
) {
  return request<{ ok: boolean; ride: EngineRide }>(
    `/v1/engine/rides/${rideId}/action`,
    { method: "POST", body: JSON.stringify({ action }) },
  );
}

export async function pushLocation(input: {
  actorId: string;
  role: "driver" | "passenger";
  lat: number;
  lng: number;
  rideId?: string | null;
  heading?: number;
  accuracyM?: number;
}) {
  return request<LiveLocation>("/v1/engine/tracking", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function searchMatches(input: {
  pickup: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  corridorMeters: CorridorMeters;
  passengerId: string;
  preferences?: Record<string, unknown>;
}) {
  return request<{
    corridorMeters: number;
    count: number;
    matches: MatchResult[];
  }>("/v1/engine/match", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function createRideRequest(input: {
  rideId: string;
  passenger: { id: string; name?: string; rating?: number };
  pickup: { lat: number; lng: number; label?: string };
  destination: { lat: number; lng: number; label?: string };
  score?: number;
}) {
  return request<{ ok: boolean; request: RideRequest }>("/v1/engine/requests", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function listRideRequests(rideId?: string) {
  const q = rideId ? `?rideId=${encodeURIComponent(rideId)}` : "";
  return request<{ items: RideRequest[] }>(`/v1/engine/requests${q}`);
}

export async function respondRequest(requestId: string, accept: boolean) {
  return request<{
    ok: boolean;
    request: RideRequest;
    ride: EngineRide;
  }>(`/v1/engine/requests/${requestId}/respond`, {
    method: "POST",
    body: JSON.stringify({ accept }),
  });
}

export async function fetchSmartStops(input: {
  point: { lat: number; lng: number };
  route: [number, number][];
  kind: "pickup" | "dropoff";
}) {
  return request<{ items: SmartStop[] }>("/v1/engine/smart-stops", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function fetchLiveEta(rideId: string) {
  return request<{
    rideId: string;
    progress?: number;
    remainingMeters?: number;
    speedMps?: number;
    eta?: LiveLocation["eta"];
    status: string;
  }>(`/v1/engine/rides/${rideId}/eta`);
}
