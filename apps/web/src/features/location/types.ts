export type LocationSource = "catalog" | "nominatim" | "map" | "gps";

export type SelectedLocation = {
  label: string;
  lat?: number;
  lng?: number;
  source?: LocationSource;
};

export type PlaceSuggestion = {
  id: string;
  label: string;
  lat: number;
  lng: number;
  source: LocationSource;
  subtitle?: string;
};
