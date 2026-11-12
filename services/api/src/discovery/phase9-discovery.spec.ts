import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DailyRouteStatus,
  ReviewStatus,
  RouteKind,
  RouteStopKind,
  ScheduleMode,
  type Account,
  type DailyRoute,
  type Profile,
  type RouteStop,
} from "@prisma/client";

import { scoreRouteForRider } from "./matching-engine";
import { resolveRiderCorridor } from "./structured-corridor";
import {
  assertCanCreateRideRequest,
  assertPendingTransition,
  toPublicRideRequestStatus,
} from "./ride-request-policy";
import { RideRequestStatus } from "@prisma/client";

const MALIR = { lat: 24.92, lng: 67.21 };
const SADDAR = { lat: 24.86, lng: 67.01 };
const FAR = { lat: 25.05, lng: 68.2 };

function baseProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    accountId: "rider-1",
    displayName: "Circler",
    avatarUrl: null,
    persona: null,
    hasVehicle: false,
    driverData: null,
    riderData: {
      preferences: { maxWalkMinutes: 20 },
    },
    commutePrefs: {
      days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      leaveAfter: "07:30",
      leaveBefore: "09:30",
    },
    paymentPrefs: null,
    homeArea: "Malir Cantt",
    workArea: "Saddar",
    homeLat: MALIR.lat,
    homeLng: MALIR.lng,
    workLat: SADDAR.lat,
    workLng: SADDAR.lng,
    notificationsEnabled: null,
    notificationCategories: null,
    setupStep: null,
    setupCompletedAt: new Date(),
    driverSetupStep: null,
    driverSetupCompletedAt: null,
    riderSetupStep: "complete",
    riderSetupCompletedAt: new Date(),
    detailsSetupCompletedAt: new Date(),
    identityCompletedAt: null,
    nicSubmittedAt: null,
    nic: null,
    reviewStatus: ReviewStatus.approved,
    reviewNote: null,
    reviewedAt: null,
    reviewedById: null,
    reportedAt: null,
    reportNote: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function baseRoute(
  overrides: Partial<DailyRoute> & { stops?: RouteStop[] } = {},
): DailyRoute & { stops: RouteStop[]; account: Account & { profile: Profile } } {
  const { stops = [], ...routeOverrides } = overrides;
  const driverProfile = baseProfile({
    accountId: "driver-1",
    displayName: "Captain",
    hasVehicle: true,
    homeArea: "Malir Cantt",
    workArea: "Saddar",
    homeLat: MALIR.lat,
    homeLng: MALIR.lng,
    workLat: SADDAR.lat,
    workLng: SADDAR.lng,
  });
  return {
    id: "route-1",
    accountId: "driver-1",
    commuteRouteId: "commute-1",
    name: "Malir → Saddar",
    status: DailyRouteStatus.active,
    routeKind: RouteKind.fixed,
    scheduleMode: ScheduleMode.fixed,
    scheduleDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    homeAddress: "Malir Cantt, Karachi",
    homeLat: MALIR.lat,
    homeLng: MALIR.lng,
    homeArrivalTime: "08:00",
    homeRadiusMeters: 800,
    destAddress: "Saddar, Karachi",
    destLat: SADDAR.lat,
    destLng: SADDAR.lng,
    destArrivalTime: "08:45",
    destRadiusMeters: 800,
    seatsAvailable: 3,
    distanceMeters: 12000,
    durationSeconds: 2400,
    encodedPolyline: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    stops,
    account: {
      id: "driver-1",
      email: "captain@test.com",
      emailVerifiedAt: new Date(),
      phoneE164: null,
      phoneVerifiedAt: null,
      passwordHash: null,
      googleSub: null,
      role: "member",
      createdAt: new Date(),
      updatedAt: new Date(),
      profile: driverProfile,
    },
    ...routeOverrides,
  };
}

describe("resolveRiderCorridor", () => {
  it("prefers saved route coordinates over profile text", () => {
    const corridor = resolveRiderCorridor(baseProfile(), {
      homeAddress: "Saved home",
      homeLat: MALIR.lat,
      homeLng: MALIR.lng,
      destAddress: "Saved dest",
      destLat: SADDAR.lat,
      destLng: SADDAR.lng,
    });
    assert.ok(corridor);
    assert.equal(corridor!.source, "saved_route");
    assert.equal(corridor!.homeStructured, true);
  });

  it("uses profile pins when no saved route", () => {
    const corridor = resolveRiderCorridor(baseProfile());
    assert.ok(corridor);
    assert.equal(corridor!.source, "profile_pins");
    assert.equal(corridor!.home.address, "Malir Cantt");
  });
});

describe("scoreRouteForRider", () => {
  it("matches compatible Captain corridor using structured coords", () => {
    const route = baseRoute();
    const corridor = resolveRiderCorridor(baseProfile())!;
    const matches = scoreRouteForRider({
      route,
      home: corridor.home,
      destination: corridor.destination,
      radiusMeters: 2500,
      riderProfile: baseProfile(),
    });
    assert.ok(matches.length > 0);
    assert.ok(matches[0]!.score > 0);
  });

  it("rejects incompatible corridor even when address text overlaps", () => {
    const route = baseRoute();
    const matches = scoreRouteForRider({
      route,
      home: {
        address: "Malir Cantt",
        lat: FAR.lat,
        lng: FAR.lng,
      },
      destination: {
        address: "Saddar",
        lat: FAR.lat + 0.01,
        lng: FAR.lng + 0.01,
      },
      radiusMeters: 2500,
      riderProfile: baseProfile(),
    });
    assert.equal(matches.length, 0);
  });

  it("rejects routes with no overlapping commute days", () => {
    const route = baseRoute({
      scheduleDays: ["Sat"],
    });
    const corridor = resolveRiderCorridor(baseProfile())!;
    const matches = scoreRouteForRider({
      route,
      home: corridor.home,
      destination: corridor.destination,
      radiusMeters: 2500,
      riderProfile: baseProfile(),
    });
    assert.equal(matches.length, 0);
  });

  it("does not mutate route data", () => {
    const route = baseRoute();
    const snapshot = JSON.stringify({
      homeLat: route.homeLat,
      homeLng: route.homeLng,
      destLat: route.destLat,
      destLng: route.destLng,
      seatsAvailable: route.seatsAvailable,
      scheduleDays: route.scheduleDays,
    });
    const corridor = resolveRiderCorridor(baseProfile())!;
    scoreRouteForRider({
      route,
      home: corridor.home,
      destination: corridor.destination,
      radiusMeters: 2500,
      riderProfile: baseProfile(),
    });
    assert.equal(
      JSON.stringify({
        homeLat: route.homeLat,
        homeLng: route.homeLng,
        destLat: route.destLat,
        destLng: route.destLng,
        seatsAvailable: route.seatsAvailable,
        scheduleDays: route.scheduleDays,
      }),
      snapshot,
    );
  });
});

describe("ride-request-policy", () => {
  it("maps declined to rejected for API consumers", () => {
    assert.equal(
      toPublicRideRequestStatus(RideRequestStatus.declined),
      "rejected",
    );
    assert.equal(
      toPublicRideRequestStatus(RideRequestStatus.pending),
      "pending",
    );
  });

  it("blocks duplicate active requests (pending or accepted)", async () => {
    const prisma = {
      rideRequest: {
        findFirst: async () => ({
          id: "req-1",
          status: RideRequestStatus.accepted,
        }),
      },
    };
    await assert.rejects(
      () =>
        assertCanCreateRideRequest(prisma, {
          riderAccountId: "rider-1",
          dailyRouteId: "route-1",
        }),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        return true;
      },
    );
  });

  it("allows accept and reject transitions from pending only", () => {
    assert.doesNotThrow(() =>
      assertPendingTransition(
        RideRequestStatus.pending,
        RideRequestStatus.accepted,
      ),
    );
    assert.doesNotThrow(() =>
      assertPendingTransition(
        RideRequestStatus.pending,
        RideRequestStatus.declined,
      ),
    );
    assert.throws(() =>
      assertPendingTransition(
        RideRequestStatus.accepted,
        RideRequestStatus.declined,
      ),
    );
  });
});
