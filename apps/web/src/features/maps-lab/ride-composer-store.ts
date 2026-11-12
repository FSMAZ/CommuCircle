"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  DEFAULT_RIDE_DETAILS,
  DRAFT_STORAGE_KEY,
  DUPLICATE_STOP_METERS,
  MAX_STOPS,
} from "./constants";
import { isNearDuplicate } from "./geo-utils";
import { fetchRoute, reverseGeocode } from "./maps-api-client";
import { buildPublishedRide, publishRideToBackend } from "./publish";
import type {
  MapPlace,
  PublishedRide,
  RideDetails,
  RideStep,
  RouteResult,
  SelectionMode,
  ValidationIssue,
} from "./types";
import { validateRideDraft } from "./validation";

function id() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function inferStep(s: {
  pickup: MapPlace | null;
  destination: MapPlace | null;
  route: RouteResult | null;
}): RideStep {
  if (!s.pickup) return "pickup";
  if (!s.destination) return "destination";
  if (!s.route) return "route";
  return "route";
}

type RideComposerState = {
  pickup: MapPlace | null;
  destination: MapPlace | null;
  stops: MapPlace[];
  route: RouteResult | null;
  selectionMode: SelectionMode;
  step: RideStep;
  routing: boolean;
  routeError: string | null;
  publishing: boolean;
  publishError: string | null;
  publishedRide: PublishedRide | null;
  details: RideDetails;
  recent: MapPlace[];
  savedPlaces: MapPlace[];
  searchHistory: MapPlace[];
  issues: ValidationIssue[];

  setSelectionMode: (mode: SelectionMode) => void;
  setStep: (step: RideStep) => void;
  goNext: () => void;
  goBack: () => void;
  setDetails: (patch: Partial<RideDetails>) => void;
  setPickup: (place: MapPlace | null) => void;
  setDestination: (place: MapPlace | null) => void;
  updatePickup: (lat: number, lng: number) => void;
  updateDestination: (lat: number, lng: number) => void;
  addStop: (place: Omit<MapPlace, "id"> & { id?: string }) => string | null;
  updateStop: (stopId: string, patch: Partial<MapPlace>) => void;
  removeStop: (stopId: string) => void;
  reorderStops: (fromIndex: number, toIndex: number) => void;
  clearRoute: () => void;
  resetDraft: () => void;
  handleMapPick: (lat: number, lng: number, label?: string) => Promise<void>;
  recalculateRoute: () => Promise<void>;
  pushRecent: (place: MapPlace) => void;
  savePlace: (place: MapPlace) => void;
  unsavePlace: (placeId: string) => void;
  pushSearchHistory: (place: MapPlace) => void;
  validate: (opts?: { requireDetails?: boolean }) => ValidationIssue[];
  publish: () => Promise<PublishedRide | null>;
};

async function computeRoute(
  pickup: MapPlace,
  destination: MapPlace,
  stops: MapPlace[],
): Promise<RouteResult> {
  return fetchRoute({
    pickup: { lat: pickup.lat, lng: pickup.lng },
    destination: { lat: destination.lat, lng: destination.lng },
    stops: stops.map((s) => ({ lat: s.lat, lng: s.lng })),
  });
}

const STEP_ORDER: RideStep[] = [
  "pickup",
  "destination",
  "route",
  "stops",
  "details",
  "publish",
];

export const useRideComposer = create<RideComposerState>()(
  persist(
    (set, get) => ({
      pickup: null,
      destination: null,
      stops: [],
      route: null,
      selectionMode: "pickup",
      step: "pickup",
      routing: false,
      routeError: null,
      publishing: false,
      publishError: null,
      publishedRide: null,
      details: { ...DEFAULT_RIDE_DETAILS },
      recent: [],
      savedPlaces: [],
      searchHistory: [],
      issues: [],

      setSelectionMode: (mode) => set({ selectionMode: mode }),
      setStep: (step) =>
        set({
          step,
          selectionMode:
            step === "pickup"
              ? "pickup"
              : step === "destination"
                ? "destination"
                : step === "stops"
                  ? "stop"
                  : null,
        }),

      goNext: () => {
        const state = get();
        const idx = STEP_ORDER.indexOf(
          state.step === "success" ? "publish" : state.step,
        );
        if (state.step === "pickup" && !state.pickup) {
          set({
            issues: [
              { field: "pickup", message: "Select a pickup to continue." },
            ],
          });
          return;
        }
        if (state.step === "destination" && !state.destination) {
          set({
            issues: [
              {
                field: "destination",
                message: "Select a destination to continue.",
              },
            ],
          });
          return;
        }
        if (state.step === "route" || state.step === "stops") {
          const issues = state.validate();
          if (issues.some((i) => i.field === "route" || i.field.startsWith("stops"))) {
            set({ issues });
            if (issues.length) return;
          }
        }
        if (state.step === "details") {
          const issues = state.validate({ requireDetails: true });
          set({ issues });
          if (issues.length) return;
        }
        const next = STEP_ORDER[Math.min(idx + 1, STEP_ORDER.length - 1)];
        get().setStep(next);
        set({ issues: [] });
      },

      goBack: () => {
        const state = get();
        if (state.step === "success") {
          get().setStep("publish");
          return;
        }
        const idx = STEP_ORDER.indexOf(state.step);
        if (idx <= 0) return;
        get().setStep(STEP_ORDER[idx - 1]);
      },

      setDetails: (patch) =>
        set((s) => ({ details: { ...s.details, ...patch } })),

      pushRecent: (place) =>
        set((s) => ({
          recent: [place, ...s.recent.filter((r) => r.id !== place.id)].slice(
            0,
            10,
          ),
        })),

      pushSearchHistory: (place) =>
        set((s) => ({
          searchHistory: [
            place,
            ...s.searchHistory.filter((r) => r.id !== place.id),
          ].slice(0, 12),
        })),

      savePlace: (place) =>
        set((s) => ({
          savedPlaces: [
            place,
            ...s.savedPlaces.filter((r) => r.id !== place.id),
          ].slice(0, 20),
        })),

      unsavePlace: (placeId) =>
        set((s) => ({
          savedPlaces: s.savedPlaces.filter((p) => p.id !== placeId),
        })),

      setPickup: (place) => {
        set({
          pickup: place,
          step: place ? "destination" : "pickup",
          selectionMode: place ? "destination" : "pickup",
          publishedRide: null,
          issues: [],
        });
        if (place) {
          get().pushRecent(place);
          get().pushSearchHistory(place);
        }
        void get().recalculateRoute();
      },

      setDestination: (place) => {
        set({
          destination: place,
          step: place ? "route" : "destination",
          selectionMode: place ? null : "destination",
          publishedRide: null,
          issues: [],
        });
        if (place) {
          get().pushRecent(place);
          get().pushSearchHistory(place);
        }
        void get().recalculateRoute();
      },

      updatePickup: (lat, lng) => {
        const pickup = get().pickup;
        if (!pickup) return;
        const placeId = pickup.id;
        set({
          pickup: {
            ...pickup,
            lat,
            lng,
            label: "Locating…",
          },
        });
        void get().recalculateRoute();
        void reverseGeocode(lat, lng).then((named) => {
          const current = get().pickup;
          if (!current || current.id !== placeId) return;
          set({
            pickup: {
              ...current,
              lat,
              lng,
              label: named.label,
              subtitle: named.subtitle,
            },
          });
        });
      },

      updateDestination: (lat, lng) => {
        const destination = get().destination;
        if (!destination) return;
        const placeId = destination.id;
        set({
          destination: {
            ...destination,
            lat,
            lng,
            label: "Locating…",
          },
        });
        void get().recalculateRoute();
        void reverseGeocode(lat, lng).then((named) => {
          const current = get().destination;
          if (!current || current.id !== placeId) return;
          set({
            destination: {
              ...current,
              lat,
              lng,
              label: named.label,
              subtitle: named.subtitle,
            },
          });
        });
      },

      addStop: (place) => {
        const state = get();
        if (state.stops.length >= MAX_STOPS) {
          set({
            issues: [
              {
                field: "stops",
                message: `Maximum ${MAX_STOPS} stops allowed.`,
              },
            ],
          });
          return null;
        }
        const anchors = [
          ...(state.pickup ? [state.pickup] : []),
          ...(state.destination ? [state.destination] : []),
          ...state.stops,
        ];
        if (isNearDuplicate(place, anchors, DUPLICATE_STOP_METERS)) {
          set({
            issues: [
              {
                field: "stops",
                message: "This stop is too close to an existing point.",
              },
            ],
          });
          return null;
        }
        const stop: MapPlace = {
          id: place.id ?? id(),
          label: place.label,
          lat: place.lat,
          lng: place.lng,
          subtitle: place.subtitle,
        };
        set((s) => ({
          stops: [...s.stops, stop],
          selectionMode: "stop",
          step: "stops",
          issues: [],
          publishedRide: null,
        }));
        get().pushRecent(stop);
        void get().recalculateRoute();
        return stop.id;
      },

      updateStop: (stopId, patch) => {
        set((s) => ({
          stops: s.stops.map((st) =>
            st.id === stopId ? { ...st, ...patch } : st,
          ),
          publishedRide: null,
        }));
        void get().recalculateRoute();
      },

      removeStop: (stopId) => {
        set((s) => ({
          stops: s.stops.filter((st) => st.id !== stopId),
          publishedRide: null,
        }));
        void get().recalculateRoute();
      },

      reorderStops: (fromIndex, toIndex) => {
        set((s) => {
          if (
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= s.stops.length ||
            toIndex >= s.stops.length
          ) {
            return s;
          }
          const next = [...s.stops];
          const [item] = next.splice(fromIndex, 1);
          next.splice(toIndex, 0, item);
          return { stops: next, publishedRide: null };
        });
        void get().recalculateRoute();
      },

      clearRoute: () => set({ route: null, routeError: null }),

      resetDraft: () =>
        set({
          pickup: null,
          destination: null,
          stops: [],
          route: null,
          selectionMode: "pickup",
          step: "pickup",
          routing: false,
          routeError: null,
          publishing: false,
          publishError: null,
          publishedRide: null,
          details: { ...DEFAULT_RIDE_DETAILS },
          issues: [],
        }),

      handleMapPick: async (lat, lng, label) => {
        const { selectionMode, step } = get();
        const placeId = id();
        // Exact clicked coordinates — never snap the pin away from the tap.
        const place: MapPlace = {
          id: placeId,
          label: label ?? "Locating…",
          lat,
          lng,
        };
        const mode =
          selectionMode ??
          (step === "pickup"
            ? "pickup"
            : step === "destination"
              ? "destination"
              : step === "stops"
                ? "stop"
                : null);

        if (mode === "pickup") {
          get().setPickup(place);
        } else if (mode === "destination") {
          get().setDestination(place);
        } else if (mode === "stop") {
          const stopId = get().addStop(place);
          if (!stopId) return;
        } else {
          return;
        }

        if (label) return;

        const named = await reverseGeocode(lat, lng);
        // Keep exact lat/lng; only refresh the human-readable name.
        if (mode === "pickup") {
          const current = get().pickup;
          if (!current || current.id !== placeId) return;
          set({
            pickup: {
              ...current,
              lat,
              lng,
              label: named.label,
              subtitle: named.subtitle,
            },
          });
          return;
        }
        if (mode === "destination") {
          const current = get().destination;
          if (!current || current.id !== placeId) return;
          set({
            destination: {
              ...current,
              lat,
              lng,
              label: named.label,
              subtitle: named.subtitle,
            },
          });
          return;
        }
        get().updateStop(placeId, {
          lat,
          lng,
          label: named.label,
          subtitle: named.subtitle,
        });
      },

      recalculateRoute: async () => {
        const { pickup, destination, stops } = get();
        if (!pickup || !destination) {
          set({ route: null, routing: false, routeError: null });
          return;
        }
        set({ routing: true, routeError: null });
        try {
          const route = await computeRoute(pickup, destination, stops);
          // Future-ready alternatives slot (empty until OSRM alternatives wired)
          set({
            route: { ...route, alternatives: route.alternatives ?? [] },
            routing: false,
            step: get().step === "destination" ? "route" : get().step,
          });
        } catch (err) {
          set({
            routing: false,
            routeError:
              err instanceof Error ? err.message : "Could not calculate route",
          });
        }
      },

      validate: (opts) => {
        const s = get();
        const issues = validateRideDraft({
          pickup: s.pickup,
          destination: s.destination,
          stops: s.stops,
          route: s.route,
          details: s.details,
          requireDetails: opts?.requireDetails,
        });
        set({ issues });
        return issues;
      },

      publish: async () => {
        const s = get();
        const issues = s.validate({ requireDetails: true });
        if (issues.length || !s.pickup || !s.destination || !s.route) {
          set({ step: issues.some((i) => i.field.includes("departure") || i.field.includes("seats")) ? "details" : s.step });
          return null;
        }
        set({ publishing: true, publishError: null });
        try {
          const ride = buildPublishedRide({
            pickup: s.pickup,
            destination: s.destination,
            stops: s.stops,
            route: s.route,
            details: s.details,
          });
          await publishRideToBackend(ride);
          set({
            publishing: false,
            publishedRide: ride,
            step: "success",
            selectionMode: null,
          });
          return ride;
        } catch (err) {
          set({
            publishing: false,
            publishError:
              err instanceof Error ? err.message : "Publish failed",
          });
          return null;
        }
      },
    }),
    {
      name: DRAFT_STORAGE_KEY,
      partialize: (s) => ({
        pickup: s.pickup,
        destination: s.destination,
        stops: s.stops,
        route: s.route,
        details: s.details,
        recent: s.recent,
        savedPlaces: s.savedPlaces,
        searchHistory: s.searchHistory,
        step:
          s.step === "success" || s.step === "publish"
            ? inferStep(s)
            : s.step,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const step = state.step;
        state.selectionMode =
          step === "pickup"
            ? "pickup"
            : step === "destination"
              ? "destination"
              : null;
        state.publishedRide = null;
        state.publishing = false;
        state.publishError = null;
      },
    },
  ),
);

export { estimateFarePkr } from "./fare";
