export type DashboardPlace = {
  address: string;
  lat: number;
  lng: number;
  arrivalTime?: string | null;
  radiusMeters?: number;
};

export type DashboardStop = {
  id: string;
  kind: "pickup" | "dropoff";
  sequence: number;
  address: string;
  lat: number;
  lng: number;
  arrivalTime: string | null;
  radiusMeters: number;
  optional: boolean;
};

export type DashboardRoute = {
  id: string;
  name: string | null;
  home: DashboardPlace;
  destination: DashboardPlace;
  stops: DashboardStop[];
  seatsAvailable: number;
  routeKind?: "fixed" | "custom";
  scheduleMode: string;
  scheduleDays: string[];
  encodedPolyline: string | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
  runsToday: boolean;
};

export type ScheduleSuggestion = {
  id: string;
  label: string;
  from: string;
  to: string;
  days: string[];
  leaveAfter: string;
};

export type DashboardTrip = {
  id: string;
  dailyRouteId: string;
  serviceDate: string;
  status: "active" | "paused" | "finished";
  startedAt: string;
  pausedAt: string | null;
  finishedAt: string | null;
};

export type RiderReputation = {
  accountId?: string;
  displayName: string;
  avatarUrl: string | null;
  persona: string | null;
  homeArea?: string | null;
  workArea?: string | null;
  nicOnFile?: boolean;
  memberSince?: string | null;
  phoneVerified?: boolean;
  contactPhone?: string | null;
  ratingAvg?: number | null;
  reviewCount?: number;
};

export type DashboardRequest = {
  id: string;
  status: "pending" | "accepted" | "rejected" | "declined" | "cancelled";
  walkMeters: number;
  walkMinutes: number;
  note: string | null;
  createdAt: string;
  alreadyReviewed?: boolean;
  rider: RiderReputation;
  stop: {
    id: string | null;
    address: string;
    lat: number;
    lng: number;
    arrivalTime: string | null;
  };
  riderHome: DashboardPlace;
  riderDestination: DashboardPlace;
  dailyRouteId: string;
};

export type DriverReview = {
  id: string;
  rating: number;
  body: string | null;
  createdAt: string;
  author: {
    displayName: string;
    avatarUrl: string | null;
    persona: string | null;
  };
};

export type DriverNotification = {
  id: string;
  title: string;
  body: string;
  kind: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

export type DriverDashboard = {
  driver: {
    displayName: string;
    avatarUrl: string | null;
    ratingAvg?: number | null;
    reviewCount?: number;
    reviewStatus?: "not_required" | "pending" | "approved" | "rejected";
    reviewNote?: string | null;
    reviewedAt?: string | null;
    approved?: boolean;
  };
  serviceDate: string;
  dayLabel: string;
  routeStatus: "ready" | "active" | "paused" | "no_route" | string;
  todayRoute: DashboardRoute | null;
  todayStops: DashboardStop[];
  trip: DashboardTrip | null;
  pendingRequests: DashboardRequest[];
  acceptedRiders: DashboardRequest[];
  recurringRoutes: DashboardRoute[];
  tripHistory: Array<DashboardTrip & { route: DashboardRoute }>;
  reviews: DriverReview[];
  notifications?: DriverNotification[];
  seatsAvailable: number;
  seatsTaken: number;
  scheduleSuggestions?: ScheduleSuggestion[];
};

export type DriverTab = "home" | "requests" | "riders" | "profile";
