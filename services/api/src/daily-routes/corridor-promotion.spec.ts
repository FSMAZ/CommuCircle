import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DailyRouteStatus,
  RouteOwnerRole,
  RouteStopKind,
  ScheduleMode,
  type Profile,
} from "@prisma/client";
import { ConfigService } from "@nestjs/config";

import {
  classifyExistingRoutes,
  deriveScheduleMode,
  evaluateCorridorPromotion,
  normalizePromotionSchedule,
  promotionFingerprintFromDraft,
  resolvePromotionStops,
} from "./corridor-promotion-core";
import { previewCorridorRouteFromProfile } from "./corridor-route-bridge";
import { CorridorPromotionService } from "./corridor-promotion.service";
import { fetchOsrmDrivingRouteStrict } from "../routing/osrm";
import { resolveReliablePakistanPlace } from "../geo/pakistan-place-resolve";

function baseProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    accountId: "acct-1",
    displayName: "Test User",
    avatarUrl: null,
    persona: null,
    hasVehicle: true,
    driverData: { seatsAvailable: 3 },
    riderData: null,
    commutePrefs: {
      cityName: "Karachi",
      days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    },
    paymentPrefs: null,
    homeArea: "Malir Cantt",
    workArea: "Saddar",
    homeLat: null,
    homeLng: null,
    workLat: null,
    workLng: null,
    notificationsEnabled: null,
    notificationCategories: null,
    setupStep: null,
    setupCompletedAt: new Date("2026-01-01"),
    driverSetupStep: "captain_complete",
    driverSetupCompletedAt: new Date("2026-01-02"),
    riderSetupStep: null,
    riderSetupCompletedAt: null,
    detailsSetupCompletedAt: new Date("2026-01-02"),
    identityCompletedAt: null,
    nicSubmittedAt: null,
    nic: null,
    reviewStatus: "approved",
    reviewNote: null,
    reviewedAt: null,
    reviewedById: null,
    reportedAt: null,
    reportNote: null,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    ...overrides,
  };
}

describe("evaluateCorridorPromotion", () => {
  it("promotes existing Captain with complete corridor", () => {
    const evaluation = evaluateCorridorPromotion(baseProfile());
    assert.equal(evaluation.eligible, true);
    assert.equal(evaluation.draft?.ownerRole, RouteOwnerRole.DRIVER);
    assert.equal(evaluation.draft?.seatsAvailable, 3);
  });

  it("promotes existing Circler with complete corridor", () => {
    const evaluation = evaluateCorridorPromotion(
      baseProfile({
        hasVehicle: false,
        driverData: null,
        driverSetupCompletedAt: null,
        riderSetupCompletedAt: new Date("2026-01-02"),
      }),
    );
    assert.equal(evaluation.eligible, true);
    assert.equal(evaluation.draft?.ownerRole, RouteOwnerRole.RIDER);
    assert.equal(evaluation.draft?.seatsAvailable, null);
  });

  it("skips incomplete corridor", () => {
    const evaluation = evaluateCorridorPromotion(
      baseProfile({ homeArea: null, workArea: null, driverData: {} }),
    );
    assert.equal(evaluation.eligible, false);
    assert.equal(evaluation.reason, "missing_corridor");
  });

  it("skips unresolved coordinates for unknown areas", () => {
    const evaluation = evaluateCorridorPromotion(
      baseProfile({
        homeArea: "Unknown Place XYZ",
        workArea: "Another Unknown ABC",
        commutePrefs: { days: ["Mon"] },
      }),
    );
    assert.equal(evaluation.eligible, false);
    assert.equal(evaluation.reason, "unresolved_coordinates");
  });

  it("prefers pinned home/work coordinates over text", () => {
    const evaluation = evaluateCorridorPromotion(
      baseProfile({
        homeLat: 24.9435,
        homeLng: 67.2098,
        workLat: 24.86,
        workLng: 67.01,
      }),
    );
    assert.equal(evaluation.draft?.home.source, "pinned");
    assert.equal(evaluation.draft?.destination.source, "pinned");
  });

  it("classifies already structured route", () => {
    const evaluation = evaluateCorridorPromotion(baseProfile());
    assert.ok(evaluation.draft);
    const reason = classifyExistingRoutes(evaluation, {
      dailyRoutes: [
        {
          id: "route-1",
          homeLat: evaluation.draft.home.lat,
          homeLng: evaluation.draft.home.lng,
          destLat: evaluation.draft.destination.lat,
          destLng: evaluation.draft.destination.lng,
          stops: [],
        },
      ],
      riderSavedRoutes: [],
    });
    assert.equal(reason, "already_structured");
  });

  it("classifies existing different route", () => {
    const evaluation = evaluateCorridorPromotion(baseProfile());
    const reason = classifyExistingRoutes(evaluation, {
      dailyRoutes: [
        {
          id: "route-1",
          homeLat: 33.6844,
          homeLng: 73.0479,
          destLat: 33.7,
          destLng: 73.05,
          stops: [],
        },
      ],
      riderSavedRoutes: [],
    });
    assert.equal(reason, "existing_different_route");
  });
});

describe("schedule preservation", () => {
  it("preserves custom commute days", () => {
    const schedule = normalizePromotionSchedule(
      baseProfile({
        commutePrefs: {
          days: ["Mon", "Wed", "Fri"],
        },
      }),
    );
    assert.ok("schedule" in schedule);
    assert.deepEqual(schedule.schedule.scheduleDays, ["Mon", "Wed", "Fri"]);
    assert.equal(schedule.schedule.scheduleMode, ScheduleMode.custom);
  });

  it("preserves weekend schedule", () => {
    const schedule = normalizePromotionSchedule(
      baseProfile({
        commutePrefs: {
          days: ["Sat", "Sun"],
        },
      }),
    );
    assert.ok("schedule" in schedule);
    assert.equal(schedule.schedule.scheduleMode, ScheduleMode.weekends);
  });

  it("reads legacy fixedSchedules days", () => {
    const schedule = normalizePromotionSchedule(
      baseProfile({
        commutePrefs: {
          fixedSchedules: [
            {
              from: "Malir Cantt",
              to: "Saddar",
              days: ["Tue", "Thu"],
            },
          ],
        },
      }),
    );
    assert.ok("schedule" in schedule);
    assert.deepEqual(schedule.schedule.scheduleDays, ["Tue", "Thu"]);
  });

  it("reads legacy driverData schedule", () => {
    const schedule = normalizePromotionSchedule(
      baseProfile({
        commutePrefs: {},
        driverData: {
          schedule: {
            days: ["Mon", "Sat"],
            departAfter: "07:30",
          },
        },
      }),
    );
    assert.ok("schedule" in schedule);
    assert.deepEqual(schedule.schedule.scheduleDays, ["Mon", "Sat"]);
    assert.equal(schedule.schedule.homeArrivalTime, "07:30");
  });

  it("reports missing schedule when no days exist", () => {
    const schedule = normalizePromotionSchedule(
      baseProfile({ commutePrefs: { cityName: "Karachi" } }),
    );
    assert.equal(schedule.reason, "missing_schedule");
  });

  it("derives daily mode for all seven days", () => {
    assert.equal(
      deriveScheduleMode(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
      ScheduleMode.daily,
    );
  });
});

describe("route stops", () => {
  it("resolves legacy routeStops in order", () => {
    const { stops, skipped } = resolvePromotionStops(
      baseProfile({
        commutePrefs: {
          cityName: "Karachi",
          days: ["Mon"],
          routeStops: ["Gulshan-e-Iqbal", "Clifton"],
        },
      }),
    );
    assert.equal(stops.length, 2);
    assert.equal(skipped.length, 0);
    assert.equal(stops[0]!.sequence, 0);
    assert.equal(stops[1]!.sequence, 1);
  });

  it("skips unresolved stops safely", () => {
    const { stops, skipped } = resolvePromotionStops(
      baseProfile({
        commutePrefs: {
          cityName: "Karachi",
          days: ["Mon"],
          routeStops: ["Gulshan-e-Iqbal", "Unknown Stop XYZ"],
        },
      }),
    );
    assert.equal(stops.length, 1);
    assert.deepEqual(skipped, ["Unknown Stop XYZ"]);
  });

  it("deduplicates duplicate stop coordinates", () => {
    const { stops } = resolvePromotionStops(
      baseProfile({
        commutePrefs: {
          cityName: "Karachi",
          days: ["Mon"],
          routeStops: ["Gulshan", "Gulshan-e-Iqbal"],
        },
      }),
    );
    assert.equal(stops.length, 1);
  });
});

describe("reliable place resolution", () => {
  it("does not resolve jitter-only unknown labels", () => {
    assert.equal(resolveReliablePakistanPlace("Random Area 999"), null);
  });

  it("resolves known legacy landmarks", () => {
    const place = resolveReliablePakistanPlace("Malir Cantt", "Karachi");
    assert.ok(place);
    assert.equal(place!.areaName, "Malir Cantt");
  });

  it("does not borrow a known pin for an unheard block name", () => {
    assert.equal(resolveReliablePakistanPlace("Clifton - Block 4", "Karachi"), null);
    assert.equal(
      resolveReliablePakistanPlace("Bahria Town - Precinct 31", "Karachi"),
      null,
    );
  });
});

describe("previewCorridorRouteFromProfile", () => {
  it("returns the same eligibility as core evaluation", () => {
    const profile = baseProfile();
    const preview = previewCorridorRouteFromProfile(profile);
    const evaluation = evaluateCorridorPromotion(profile);
    assert.equal(preview.eligible, evaluation.eligible);
  });

  it("repeated dry-run is stable", () => {
    const profile = baseProfile();
    const a = previewCorridorRouteFromProfile(profile);
    const b = previewCorridorRouteFromProfile(profile);
    assert.deepEqual(a, b);
  });
});

describe("CorridorPromotionService integration", () => {
  it("promotes twice without creating duplicate routes or mutating profile", async () => {
    const profile = baseProfile();
    const profileSnapshot = structuredClone(profile);
    const evaluation = evaluateCorridorPromotion(profile);
    assert.ok(evaluation.draft);

    const dailyRoutes: Array<{
      id: string;
      commuteRouteId: string;
      accountId: string;
      homeLat: number;
      homeLng: number;
      destLat: number;
      destLng: number;
      stops: Array<{ lat: number; lng: number; sequence: number }>;
    }> = [];
    const commuteRoutes: Array<{ id: string }> = [];
    let dailyRouteCounter = 0;
    let commuteRouteCounter = 0;
    let stopCounter = 0;

    const prisma = {
      profile: {
        findUnique: async () => profile,
        findMany: async () => [profile],
      },
      dailyRoute: {
        findMany: async () =>
          dailyRoutes.map((route) => ({
            ...route,
            status: DailyRouteStatus.active,
            stops: route.stops.map((stop, sequence) => ({
              ...stop,
              id: `stop-${sequence}`,
              kind: RouteStopKind.pickup,
              address: "Stop",
            })),
          })),
      },
      riderSavedRoute: {
        findMany: async () => [],
      },
      $transaction: async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = {
          commuteRoute: {
            create: async () => {
              commuteRouteCounter += 1;
              const row = { id: `commute-${commuteRouteCounter}` };
              commuteRoutes.push(row);
              return row;
            },
          },
          dailyRoute: {
            create: async ({ data }: { data: Record<string, unknown> }) => {
              dailyRouteCounter += 1;
              const id = `daily-${dailyRouteCounter}`;
              const commuteRouteId = (data.commuteRouteId as string) ?? "commute-1";
              const stopsCreate = data.stops as {
                create: Array<Record<string, unknown>>;
              };
              const stops = (stopsCreate?.create ?? []).map((stop, sequence) => {
                stopCounter += 1;
                return {
                  lat: stop.lat as number,
                  lng: stop.lng as number,
                  sequence,
                };
              });
              dailyRoutes.push({
                id,
                commuteRouteId,
                accountId: data.accountId as string,
                homeLat: data.homeLat as number,
                homeLng: data.homeLng as number,
                destLat: data.destLat as number,
                destLng: data.destLng as number,
                stops,
              });
              return { id, commuteRouteId };
            },
          },
        };
        return fn(tx);
      },
    };

    const config = new ConfigService({ OSRM_URL: "" });
    const service = new CorridorPromotionService(prisma as never, config);

    const first = await service.ensurePromotedRoute(profile.accountId, profile);
    const second = await service.ensurePromotedRoute(profile.accountId, profile);

    assert.ok(first);
    assert.ok(second);
    assert.equal(first!.id, second!.id);
    assert.equal(dailyRoutes.length, 1);
    assert.equal(stopCounter, evaluation.draft.stops.length);
    assert.deepEqual(profile, profileSnapshot);
  });

  it("does not change hasVehicle reviewStatus or setupCompletedAt", async () => {
    const profile = baseProfile({
      hasVehicle: false,
      reviewStatus: "pending",
      setupCompletedAt: new Date("2025-06-01"),
    });
    const evaluation = evaluateCorridorPromotion(profile);
    assert.equal(evaluation.eligible, true);
    assert.equal(profile.hasVehicle, false);
    assert.equal(profile.reviewStatus, "pending");
    assert.equal(profile.setupCompletedAt?.toISOString(), "2025-06-01T00:00:00.000Z");
  });
});

describe("OSRM promotion geometry", () => {
  it("returns null when OSRM URL is missing", async () => {
    const result = await fetchOsrmDrivingRouteStrict(undefined, [
      { lat: 24.9435, lng: 67.2098 },
      { lat: 24.86, lng: 67.01 },
    ]);
    assert.equal(result, null);
  });
});

describe("promotion fingerprint", () => {
  it("matches equivalent corridor drafts", () => {
    const evaluation = evaluateCorridorPromotion(baseProfile());
    assert.ok(evaluation.draft);
    const fp = promotionFingerprintFromDraft(evaluation.draft);
    const fp2 = promotionFingerprintFromDraft(evaluation.draft);
    assert.equal(fp, fp2);
  });
});
