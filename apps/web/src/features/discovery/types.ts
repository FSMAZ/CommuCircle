export type DiscoveryPlace = {
  address: string;
  lat: number;
  lng: number;
  placeId?: string | null;
};

export type DiscoveryHints = {
  homeArea: string | null;
  workArea: string | null;
  pickupArea: string | null;
  dropoffArea: string | null;
  commuteRoute: { from?: string; to?: string } | null;
  cityId: string | null;
  cityName: string | null;
  defaultRadiusMeters: number;
};

export type TrustIndicator = {
  code: string;
  label: string;
  ok: boolean;
};

export type CircleMatch = {
  matched: boolean;
  label: string;
  kind: "university" | "company" | "area" | "none";
};

export type MatchFactor = {
  code: string;
  label: string;
  score: number;
  detail: string;
};

export type DiscoveryMatch = {
  id: string;
  dailyRouteId: string;
  stopId: string | null;
  stopKind: "home" | "pickup" | "dropoff";
  stopAddress: string;
  stopLat: number;
  stopLng: number;
  stopRadiusMeters: number;
  distanceMeters: number;
  walkingMinutes: number;
  eta: string | null;
  seatsAvailable: number;
  routeKind?: "fixed" | "custom";
  scheduleDays: string[];
  scheduleMode: string;
  stops?: Array<{
    id?: string;
    lat: number;
    lng: number;
    address?: string;
    kind?: string;
  }>;
  routePreview: {
    name: string | null;
    from: string;
    to: string;
    destLat?: number;
    destLng?: number;
    homeLat?: number;
    homeLng?: number;
    distanceMeters: number | null;
    durationSeconds: number | null;
    encodedPolyline: string | null;
    geometrySource?: string | null;
  };
  driver: {
    accountId: string;
    displayName: string;
    avatarUrl: string | null;
    persona: string | null;
    vehicle: string;
    vehicleType: string | null;
    workArea: string | null;
    photos?: string[];
    nicOnFile?: boolean;
    reviewStatus?: string | null;
  };
  scheduleMatch?: {
    matched: boolean;
    days: string[];
    label: string;
  };
  circleMatch: CircleMatch;
  trust: TrustIndicator[];
  trustScore?: number;
  factors?: MatchFactor[];
  reasons?: string[];
  why?: string;
  score: number;
};

export type DiscoverySearchResponse = {
  radiusMeters: number;
  home: DiscoveryPlace;
  destination: DiscoveryPlace;
  scannedRouteCount?: number;
  items: DiscoveryMatch[];
  emptyHint: string | null;
};

export type RideRequest = {
  id: string;
  status: "pending" | "accepted" | "rejected" | "declined" | "cancelled";
  walkMeters: number;
  walkMinutes: number;
  note: string | null;
  paymentMethod?: "cash" | "easypaisa" | "jazzcash";
  paymentAccount?: string | null;
  createdAt: string;
  updatedAt: string;
  home: DiscoveryPlace;
  destination: DiscoveryPlace;
  stop: {
    id: string | null;
    address: string;
    lat: number;
    lng: number;
    arrivalTime: string | null;
  };
  route: {
    id: string;
    name: string | null;
    from: string;
    to: string;
    seatsAvailable: number;
    routeKind?: "fixed" | "custom";
    scheduleDays: string[];
  };
  driver: {
    accountId?: string;
    displayName: string;
    avatarUrl: string | null;
    vehicle: string;
    vehicleType?: string | null;
    vehicleColor?: string | null;
    vehiclePlate?: string | null;
    vehicleSeats?: number | null;
    persona: string | null;
    homeArea?: string | null;
    workArea?: string | null;
    nicOnFile?: boolean;
    memberSince?: string | null;
    ratingAvg?: number | null;
    reviewCount?: number;
    phoneVerified?: boolean;
    contactPhone?: string | null;
    photos?: string[];
  };
};
