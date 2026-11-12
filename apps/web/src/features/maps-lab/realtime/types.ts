export type LabRole = "compose" | "driver" | "passenger";

export type CorridorMeters = 250 | 500 | 750 | 1000;

export type RideLifecycleStatus =
  | "draft"
  | "published"
  | "searching"
  | "matched"
  | "driver_accepted"
  | "passenger_accepted"
  | "driver_arriving"
  | "passenger_picked_up"
  | "in_progress"
  | "completed"
  | "cancelled";

export type LiveLocation = {
  actorId: string;
  role: "driver" | "passenger";
  lat: number;
  lng: number;
  heading: number;
  speedMps: number;
  online: boolean;
  idle: boolean;
  rideId?: string | null;
  progress?: number | null;
  remainingMeters?: number | null;
  eta?: {
    remainingSeconds: number;
    trafficDelaySeconds: number;
    arrivalIso: string;
  } | null;
  updatedAt?: string;
};

export type SmartStop = {
  id: string;
  label: string;
  kind: string;
  lat: number;
  lng: number;
  walkMeters: number;
  alongRouteMeters?: number;
  score: number;
  reason: string;
  trafficDelaySeconds?: number;
};

export type MatchResult = {
  rideId: string;
  score: number;
  breakdown: Record<string, number>;
  corridorMeters: number;
  pickup: {
    distanceMeters: number;
    alongRouteMeters: number;
    walkMinutes: number;
    nearest: { lat: number; lng: number };
    suggested: { lat: number; lng: number };
  };
  destination: {
    distanceMeters: number;
    alongRouteMeters: number;
    walkMinutes: number;
    nearest: { lat: number; lng: number };
    suggested: { lat: number; lng: number };
  };
  detourSeconds: number;
  summary?: string;
  details?: Record<string, unknown>;
  driver: {
    id: string;
    name: string;
    rating: number;
    vehicle: { type: string; label: string };
  };
  remainingSeats: number;
  status: string;
  etaIso?: string;
  distanceMeters?: number;
  durationSeconds?: number;
  smartPickup?: SmartStop[];
  smartDropoff?: SmartStop[];
};

export type RideRequest = {
  requestId: string;
  rideId: string;
  passenger: {
    id: string;
    name?: string;
    rating?: number;
  };
  pickup: { lat: number; lng: number; label?: string };
  destination: { lat: number; lng: number; label?: string };
  score?: number | null;
  status: string;
  ttlSeconds: number;
  createdAt: string;
  expiresAt: number;
};

export type EngineRide = {
  rideId: string;
  status: RideLifecycleStatus | string;
  summary?: string;
  remainingSeats?: number;
  coordinates?: [number, number][];
  distanceMeters?: number;
  durationSeconds?: number;
  etaIso?: string;
  details?: Record<string, unknown>;
  passengers?: Array<Record<string, unknown>>;
  driverLocation?: Partial<LiveLocation> & {
    lat: number;
    lng: number;
  };
  pickup?: { lat: number; lng: number; label?: string };
  destination?: { lat: number; lng: number; label?: string };
  stops?: Array<{ lat: number; lng: number; label?: string }>;
};

export type RealtimeNotification = {
  id: string;
  type: string;
  title: string;
  description?: string;
  at: number;
};
