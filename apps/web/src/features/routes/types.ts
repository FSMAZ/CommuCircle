export type ScheduleMode = "weekdays" | "weekends" | "daily" | "custom";
export type RouteKind = "fixed" | "custom";
export type StopKind = "pickup" | "dropoff";

export type PlacePoint = {
  address: string;
  lat: number;
  lng: number;
  placeId?: string | null;
  radiusMeters: number;
  arrivalTime?: string | null;
  note?: string | null;
};

export type DraftStop = PlacePoint & {
  clientId: string;
  kind: StopKind;
  optional: boolean;
};

export type DailyRoute = {
  id: string;
  name: string | null;
  home: PlacePoint;
  destination: PlacePoint;
  stops: Array<
    PlacePoint & {
      id: string;
      kind: StopKind;
      sequence: number;
      optional: boolean;
    }
  >;
  seatsAvailable: number;
  routeKind: RouteKind;
  scheduleMode: ScheduleMode;
  scheduleDays: string[];
  encodedPolyline: string | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type PlannerHints = {
  homeArea: string | null;
  workArea: string | null;
  defaultRoute: { from?: string; to?: string } | null;
  seatsAvailable: number;
};

export type ScheduleSuggestion = {
  id: string;
  kind: "fixed";
  label: string;
  from: string;
  to: string;
  days: string[];
  leaveAfter: string;
  leaveBefore?: string;
};

export type DailyRoutesListResponse = {
  items: DailyRoute[];
  hints: PlannerHints;
  scheduleSuggestions?: ScheduleSuggestion[];
};

export type UpsertDailyRouteBody = {
  name?: string | null;
  home: PlacePoint;
  destination: PlacePoint;
  stops: Array<{
    kind: StopKind;
    sequence: number;
    address: string;
    lat: number;
    lng: number;
    placeId?: string | null;
    radiusMeters?: number;
    arrivalTime?: string | null;
    optional?: boolean;
  }>;
  seatsAvailable: number;
  routeKind: RouteKind;
  scheduleMode: ScheduleMode;
  scheduleDays: string[];
  encodedPolyline?: string | null;
  distanceMeters?: number | null;
  durationSeconds?: number | null;
};

export type RouteDraft = {
  name: string;
  home: PlacePoint | null;
  destination: PlacePoint | null;
  stops: DraftStop[];
  seatsAvailable: number;
  routeKind: RouteKind;
  scheduleMode: ScheduleMode;
  scheduleDays: string[];
  encodedPolyline: string | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
  durationInTrafficSeconds?: number | null;
  /** True when the line is approximate (routing unavailable). */
  routeApproximate?: boolean;
};

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
export const WEEKENDS = ["Sat", "Sun"] as const;
export const ALL_DAYS = [...WEEKDAYS, ...WEEKENDS] as const;
