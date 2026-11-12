export type LatLng = {
  lat: number;
  lng: number;
};

export type MapPlace = LatLng & {
  id: string;
  label: string;
  subtitle?: string;
};

export type RouteResult = {
  coordinates: [number, number][]; // [lng, lat] for MapLibre
  distanceMeters: number;
  durationSeconds: number;
  etaIso: string;
  provider?: string;
  /** Future-ready: alternate OSRM routes */
  alternatives?: RouteResult[];
};

export type SelectionMode = "pickup" | "destination" | "stop" | null;

export type RideStep =
  | "pickup"
  | "destination"
  | "route"
  | "stops"
  | "details"
  | "publish"
  | "success";

export type RideType = "one_time" | "daily" | "weekly" | "monthly";
export type VehicleType = "car" | "suv" | "van" | "bike";
export type AcPreference = "ac" | "non_ac" | "either";
export type MusicPreference = "any" | "soft" | "none" | "upbeat";

export type RideDetails = {
  rideType: RideType;
  seatsAvailable: number;
  vehicleType: VehicleType;
  pricePkr: number | null;
  departureAt: string; // ISO local datetime input value
  notes: string;
  luggageOk: boolean;
  womenOnly: boolean;
  ac: AcPreference;
  smokingAllowed: boolean;
  music: MusicPreference;
};

export type SearchHit = {
  id: string;
  label: string;
  subtitle?: string;
  lat: number;
  lng: number;
  /** google = Places/Geocoder · local = curated fallback */
  kind?: "google" | "local";
  placeId?: string;
};

export type PublishedRide = {
  rideId: string;
  encodedPolyline: string;
  waypoints: MapPlace[];
  pickup: MapPlace;
  destination: MapPlace;
  stops: MapPlace[];
  distanceMeters: number;
  durationSeconds: number;
  etaIso: string;
  details: RideDetails;
  summary: string;
  publishedAt: string;
  coordinates: [number, number][];
};

export type ValidationIssue = {
  field: string;
  message: string;
};
