import type { MapPlace, RideDetails } from "./types";

export const MIN_ROUTE_METERS = 400;
export const MAX_STOPS = 8;
export const DUPLICATE_STOP_METERS = 45;
export const DRAFT_STORAGE_KEY = "commucircle.maps-lab.ride-draft.v1";
export const SAVED_PLACES_KEY = "commucircle.maps-lab.saved-places.v1";
export const SEARCH_HISTORY_KEY = "commucircle.maps-lab.search-history.v1";

export const DEFAULT_RIDE_DETAILS: RideDetails = {
  rideType: "one_time",
  seatsAvailable: 3,
  vehicleType: "car",
  pricePkr: null,
  departureAt: "",
  notes: "",
  luggageOk: true,
  womenOnly: false,
  ac: "ac",
  smokingAllowed: false,
  music: "any",
};

export const POPULAR_PLACES: MapPlace[] = [
  {
    id: "pop-khi-clifton",
    label: "Clifton",
    subtitle: "Popular · Karachi",
    lat: 24.8125,
    lng: 67.0225,
  },
  {
    id: "pop-khi-dha",
    label: "DHA Phase 5",
    subtitle: "Popular · Karachi",
    lat: 24.8055,
    lng: 67.0682,
  },
  {
    id: "pop-khi-gulshan",
    label: "Gulshan-e-Iqbal",
    subtitle: "Popular · Karachi",
    lat: 24.918,
    lng: 67.097,
  },
  {
    id: "pop-khi-airport",
    label: "Jinnah International Airport",
    subtitle: "Popular · Karachi",
    lat: 24.906,
    lng: 67.1608,
  },
  {
    id: "pop-lhr-gulberg",
    label: "Gulberg",
    subtitle: "Popular · Lahore",
    lat: 31.51,
    lng: 74.345,
  },
  {
    id: "pop-isb-blue",
    label: "Blue Area",
    subtitle: "Popular · Islamabad",
    lat: 33.718,
    lng: 73.071,
  },
];

export const RIDE_STEPS: Array<{ id: import("./types").RideStep; label: string }> =
  [
    { id: "pickup", label: "Pickup" },
    { id: "destination", label: "Destination" },
    { id: "route", label: "Route" },
    { id: "stops", label: "Stops" },
    { id: "details", label: "Details" },
    { id: "publish", label: "Publish" },
  ];
