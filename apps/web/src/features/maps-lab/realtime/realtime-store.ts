"use client";

import { create } from "zustand";

import {
  createRideRequest,
  getEngineRide,
  listRideRequests,
  publishToEngine,
  pushLocation,
  respondRequest,
  rideAction,
  searchMatches,
} from "./api";
import {
  DEFAULT_CORRIDOR,
  DRIVER_ID,
  PASSENGER_ID,
} from "./constants";
import type {
  CorridorMeters,
  EngineRide,
  LabRole,
  LiveLocation,
  MatchResult,
  RealtimeNotification,
  RideRequest,
  SmartStop,
} from "./types";

type PassengerSearch = {
  pickup: { lat: number; lng: number; label: string } | null;
  destination: { lat: number; lng: number; label: string } | null;
};

type RealtimeState = {
  role: LabRole;
  connected: boolean;
  corridorMeters: CorridorMeters;
  activeRideId: string | null;
  activeRide: EngineRide | null;
  driverLocation: LiveLocation | null;
  passengerLocation: LiveLocation | null;
  locations: Record<string, LiveLocation>;
  matches: MatchResult[];
  selectedMatch: MatchResult | null;
  requests: RideRequest[];
  notifications: RealtimeNotification[];
  searching: boolean;
  searchError: string | null;
  passengerSearch: PassengerSearch;
  smartPickup: SmartStop[];
  smartDropoff: SmartStop[];
  requestBusy: boolean;
  simRunning: boolean;

  setRole: (role: LabRole) => void;
  setConnected: (v: boolean) => void;
  setCorridor: (m: CorridorMeters) => void;
  setPassengerPoint: (
    kind: "pickup" | "destination",
    point: { lat: number; lng: number; label: string } | null,
  ) => void;
  ingestLocation: (loc: LiveLocation) => void;
  pushNotification: (n: Omit<RealtimeNotification, "id" | "at">) => void;
  dismissNotification: (id: string) => void;
  registerPublishedRide: (ride: Record<string, unknown>) => Promise<void>;
  refreshRide: (rideId: string) => Promise<void>;
  refreshRequests: () => Promise<void>;
  runMatchSearch: () => Promise<void>;
  selectMatch: (m: MatchResult | null) => void;
  requestSelectedRide: () => Promise<void>;
  acceptRequest: (requestId: string) => Promise<void>;
  rejectRequest: (requestId: string) => Promise<void>;
  driverAction: (
    action:
      | "start_arriving"
      | "pickup_passenger"
      | "start_trip"
      | "complete_stop"
      | "end_ride"
      | "cancel",
  ) => Promise<void>;
  reportLocation: (input: {
    role: "driver" | "passenger";
    lat: number;
    lng: number;
    heading?: number;
  }) => Promise<void>;
  setSimRunning: (v: boolean) => void;
  handleWsEvent: (event: string, payload: unknown) => void;
};

function nid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const useRealtimeStore = create<RealtimeState>((set, get) => ({
  role: "compose",
  connected: false,
  corridorMeters: DEFAULT_CORRIDOR,
  activeRideId: null,
  activeRide: null,
  driverLocation: null,
  passengerLocation: null,
  locations: {},
  matches: [],
  selectedMatch: null,
  requests: [],
  notifications: [],
  searching: false,
  searchError: null,
  passengerSearch: { pickup: null, destination: null },
  smartPickup: [],
  smartDropoff: [],
  requestBusy: false,
  simRunning: false,

  setRole: (role) => set({ role }),
  setConnected: (connected) => set({ connected }),
  setCorridor: (corridorMeters) => set({ corridorMeters }),
  setSimRunning: (simRunning) => set({ simRunning }),

  setPassengerPoint: (kind, point) =>
    set((s) => ({
      passengerSearch: { ...s.passengerSearch, [kind]: point },
    })),

  ingestLocation: (loc) =>
    set((s) => {
      const locations = { ...s.locations, [loc.actorId]: loc };
      return {
        locations,
        driverLocation:
          loc.role === "driver" || loc.actorId === DRIVER_ID
            ? loc
            : s.driverLocation,
        passengerLocation:
          loc.role === "passenger" || loc.actorId === PASSENGER_ID
            ? loc
            : s.passengerLocation,
      };
    }),

  pushNotification: (n) =>
    set((s) => ({
      notifications: [
        ...s.notifications,
        { ...n, id: nid(), at: Date.now() },
      ].slice(-8),
    })),

  dismissNotification: (id) =>
    set((s) => ({
      notifications: s.notifications.filter((n) => n.id !== id),
    })),

  registerPublishedRide: async (ride) => {
    const res = await publishToEngine({
      ...ride,
      driverId: DRIVER_ID,
    });
    set({
      activeRideId: res.ride.rideId,
      activeRide: res.ride,
    });
    get().pushNotification({
      type: "ride_published",
      title: "Ride live on network",
      description: "Switch to Driver to track GPS and accept requests.",
    });
  },

  refreshRide: async (rideId) => {
    const ride = await getEngineRide(rideId);
    set({ activeRide: ride, activeRideId: rideId });
  },

  refreshRequests: async () => {
    const rideId = get().activeRideId;
    if (!rideId) return;
    const res = await listRideRequests(rideId);
    set({ requests: res.items.filter((r) => r.status === "pending") });
  },

  runMatchSearch: async () => {
    const { passengerSearch, corridorMeters } = get();
    if (!passengerSearch.pickup || !passengerSearch.destination) {
      set({ searchError: "Set pickup and destination to search." });
      return;
    }
    set({ searching: true, searchError: null });
    try {
      const res = await searchMatches({
        pickup: passengerSearch.pickup,
        destination: passengerSearch.destination,
        corridorMeters,
        passengerId: PASSENGER_ID,
        preferences: { womenOk: true, preferAc: true },
      });
      set({
        searching: false,
        matches: res.matches,
        selectedMatch: res.matches[0] ?? null,
        smartPickup: res.matches[0]?.smartPickup ?? [],
        smartDropoff: res.matches[0]?.smartDropoff ?? [],
      });
      if (!res.matches.length) {
        set({
          searchError:
            "No rides in corridor. Widen corridor or wait for a driver.",
        });
      }
    } catch (err) {
      set({
        searching: false,
        searchError:
          err instanceof Error ? err.message : "Match search failed",
      });
    }
  },

  selectMatch: (m) =>
    set({
      selectedMatch: m,
      smartPickup: m?.smartPickup ?? [],
      smartDropoff: m?.smartDropoff ?? [],
      activeRideId: m?.rideId ?? get().activeRideId,
    }),

  requestSelectedRide: async () => {
    const { selectedMatch, passengerSearch } = get();
    if (!selectedMatch || !passengerSearch.pickup || !passengerSearch.destination) {
      return;
    }
    set({ requestBusy: true });
    try {
      await createRideRequest({
        rideId: selectedMatch.rideId,
        passenger: {
          id: PASSENGER_ID,
          name: "Lab Passenger",
          rating: 4.8,
        },
        pickup: passengerSearch.pickup,
        destination: passengerSearch.destination,
        score: selectedMatch.score,
      });
      set({
        activeRideId: selectedMatch.rideId,
        requestBusy: false,
      });
      get().pushNotification({
        type: "ride_request",
        title: "Request sent",
        description: "Waiting for driver to accept…",
      });
      await get().refreshRide(selectedMatch.rideId);
    } catch (err) {
      set({ requestBusy: false });
      get().pushNotification({
        type: "error",
        title: "Request failed",
        description: err instanceof Error ? err.message : "Try again",
      });
    }
  },

  acceptRequest: async (requestId) => {
    const res = await respondRequest(requestId, true);
    set({ activeRide: res.ride, requests: [] });
    get().pushNotification({
      type: "ride_accepted",
      title: "Passenger accepted",
      description: "Head to pickup when ready.",
    });
    await get().refreshRequests();
  },

  rejectRequest: async (requestId) => {
    await respondRequest(requestId, false);
    get().pushNotification({
      type: "ride_rejected",
      title: "Request declined",
    });
    await get().refreshRequests();
  },

  driverAction: async (action) => {
    const rideId = get().activeRideId;
    if (!rideId) return;
    const res = await rideAction(rideId, action);
    set({ activeRide: res.ride });
    get().pushNotification({
      type: "ride_status",
      title: `Ride → ${String(res.ride.status).replace(/_/g, " ")}`,
    });
  },

  reportLocation: async ({ role, lat, lng, heading }) => {
    const loc = await pushLocation({
      actorId: role === "driver" ? DRIVER_ID : PASSENGER_ID,
      role,
      lat,
      lng,
      heading,
      rideId: get().activeRideId,
      accuracyM: 8,
    });
    get().ingestLocation(loc);
  },

  handleWsEvent: (event, payload) => {
    const p = payload as Record<string, unknown>;
    switch (event) {
      case "connected":
        set({ connected: true });
        break;
      case "location":
        get().ingestLocation(payload as LiveLocation);
        break;
      case "ride_request":
        get().pushNotification({
          type: "ride_request",
          title: "New ride request",
          description: `Score ${String((p as RideRequest).score ?? "—")}`,
        });
        void get().refreshRequests();
        break;
      case "ride_accepted":
        get().pushNotification({
          type: "ride_accepted",
          title: "Ride accepted",
          description: "Driver is coordinating pickup.",
        });
        if (get().activeRideId) void get().refreshRide(get().activeRideId!);
        break;
      case "ride_rejected":
        get().pushNotification({
          type: "ride_rejected",
          title: "Ride rejected",
        });
        break;
      case "ride_status":
      case "eta_changed":
        if (typeof p.rideId === "string") void get().refreshRide(p.rideId);
        break;
      case "ride_published":
        break;
      default:
        break;
    }
  },
}));
