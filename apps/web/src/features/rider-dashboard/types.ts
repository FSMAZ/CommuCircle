export type RiderPlace = {
  address: string;
  lat: number;
  lng: number;
};

export type RiderPickup = RiderPlace & {
  id: string | null;
  arrivalTime: string | null;
};

export type RiderTodayRide = {
  requestId: string;
  status: "pending" | "accepted" | "rejected" | "cancelled";
  walkMeters: number;
  walkMinutes: number;
  pickup: RiderPickup;
  home: RiderPlace;
  destination: RiderPlace;
  driverEta: string | null;
  driverTripStatus: "active" | "paused" | "finished" | null;
  route: {
    id: string;
    name: string | null;
    from: string;
    to: string;
    encodedPolyline: string | null;
    scheduleDays: string[];
    geometrySource?: string | null;
  };
  driver: {
    accountId: string;
    displayName: string;
    avatarUrl: string | null;
    persona: string | null;
    vehicle: string;
    vehicleType: string | null;
  };
  createdAt: string;
};

export type RiderNextPickup = {
  address: string;
  lat: number;
  lng: number;
  arrivalTime: string | null;
  walkMeters: number;
  walkMinutes: number;
  instruction: string;
};

export type RiderSavedRoute = {
  id: string;
  name: string | null;
  home: RiderPlace;
  destination: RiderPlace;
};

export type RiderFavoriteDriver = {
  accountId: string;
  displayName: string;
  avatarUrl: string | null;
  vehicle: string;
};

export type RiderNearbyRoute = {
  id: string;
  name: string | null;
  from: string;
  to: string;
  seatsAvailable: number;
  scheduleDays: string[];
  distanceMeters: number | null;
  driverName: string;
};

export type RiderCommuteRoute = {
  home: RiderPlace;
  destination: RiderPlace;
  source: "saved_route" | "profile_pins" | "profile_text";
  homeStructured: boolean;
  destinationStructured: boolean;
};

export type RiderMatchedRoute = {
  id: string;
  dailyRouteId: string;
  stopId: string | null;
  score: number;
  walkMeters: number;
  walkMinutes: number;
  eta: string | null;
  from: string;
  to: string;
  seatsAvailable: number;
  scheduleDays: string[];
  driverName: string;
  driverAccountId: string;
  reasons: string[];
};

export type RiderNotification = {
  id: string;
  title: string;
  body: string;
  kind: string;
  href: string | null;
  read: boolean;
  createdAt: string;
};

export type RiderDashboard = {
  rider: {
    displayName: string;
    avatarUrl: string | null;
    homeArea: string | null;
    workArea: string | null;
    hints: {
      pickupArea: string | null;
      dropoffArea: string | null;
    };
  };
  serviceDate: string;
  dayLabel: string;
  commuteRoute: RiderCommuteRoute | null;
  openRequests: RiderTodayRide[];
  matchedRoutes: RiderMatchedRoute[];
  todayRide: RiderTodayRide | null;
  nextPickup: RiderNextPickup | null;
  driverEta: string | null;
  driverTripStatus: "active" | "paused" | "finished" | null;
  savedRoutes: RiderSavedRoute[];
  favoriteDrivers: RiderFavoriteDriver[];
  rideHistory: RiderTodayRide[];
  nearbyRoutes: RiderNearbyRoute[];
  notifications: RiderNotification[];
  unreadNotifications: number;
};
