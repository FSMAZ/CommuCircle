import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ReviewStatus, type Profile } from "@prisma/client";

import { deepMergeJson } from "./common/json-merge";
import {
  computeNextStep,
  isScheduleCompleteForRouting,
  REQUIRED_CONSENTS,
} from "./common/onboarding";
import { shouldApplyHasVehiclePatch } from "./common/profile-patch";
import { resolveCaptainReviewUpdate, captainSubmissionFingerprint } from "./common/captain-setup";
import { computeProfileCompletion } from "./common/profile";
import {
  assertCanCreateRideRequest,
  assertPendingTransition,
  toPublicRideRequestStatus,
} from "./discovery/ride-request-policy";
import { RideRequestStatus } from "@prisma/client";
import { authorizeRealtimeChannelJoin } from "./realtime/ws-channel-auth";
import {
  promotionFingerprintFromDraft,
  evaluateCorridorPromotion,
} from "./daily-routes/corridor-promotion-core";
import { resolveLaunchState, readLaunchConfigFromEnv } from "../../../packages/domain/src/launch";
import { assertDbWipeAllowed } from "./common/production-safety";

function baseProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    accountId: "acct-1",
    displayName: "Legacy User",
    avatarUrl: null,
    persona: null,
    hasVehicle: false,
    driverData: null,
    riderData: null,
    commutePrefs: {
      days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      leaveAfter: "07:30",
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
    setupStep: "complete",
    setupCompletedAt: new Date("2025-01-01"),
    driverSetupStep: null,
    driverSetupCompletedAt: null,
    riderSetupStep: "complete",
    riderSetupCompletedAt: new Date("2025-01-01"),
    detailsSetupCompletedAt: null,
    identityCompletedAt: null,
    nicSubmittedAt: null,
    nic: null,
    reviewStatus: ReviewStatus.approved,
    reviewNote: null,
    reviewedAt: new Date("2025-01-01"),
    reviewedById: null,
    reportedAt: null,
    reportNote: null,
    createdAt: new Date("2025-01-01"),
    updatedAt: new Date("2025-01-01"),
    ...overrides,
  };
}

describe("Phase 11 regression — roles & onboarding", () => {
  it("1–3: Circler/Captain roles are preserved; Captain cannot downgrade", () => {
    assert.equal(shouldApplyHasVehiclePatch(true, false), false);
    assert.equal(shouldApplyHasVehiclePatch(false, true), true);
    assert.equal(shouldApplyHasVehiclePatch(true, true), true);
    assert.equal(shouldApplyHasVehiclePatch(false, false), true);
    assert.equal(shouldApplyHasVehiclePatch(null, false), true);
  });

  it("4: approved Captain reviewStatus preserved when submission unchanged", () => {
    const draft = {
      nic: "3520212345671",
      avatarUrl: "/uploads/face.jpg",
      vehicles: [{ id: "v1", brand: "Toyota", model: "Corolla", registrationNumber: "ABC-123", photos: ["/a.jpg"] }],
    };
    const fingerprint = captainSubmissionFingerprint(draft);
    const update = resolveCaptainReviewUpdate({
      currentReviewStatus: ReviewStatus.approved,
      hasVehicle: true,
      previousFingerprint: fingerprint,
      nextFingerprint: fingerprint,
    });
    assert.deepEqual(update, {});
  });

  it("6–7: legacy pre-launch commute + re-onboarding stay safe", () => {
    const legacy = baseProfile({
      commutePrefs: { days: ["Mon", "Wed", "Fri"], leaveAfter: "08:00" },
    });
    assert.equal(isScheduleCompleteForRouting(legacy), true);
    assert.equal(
      computeNextStep({
        setupCompletedAt: legacy.setupCompletedAt,
        commutePrefs: legacy.commutePrefs,
        consentsOk: true,
      }),
      "none",
    );
    assert.equal(
      computeNextStep({
        setupCompletedAt: legacy.setupCompletedAt,
        commutePrefs: legacy.commutePrefs,
        consentsOk: true,
      }),
      "none",
    );
  });

  it("9: grandfathered users stay identity-complete without new fields", () => {
    const completion = computeProfileCompletion(
      baseProfile({ avatarUrl: null, nic: null }),
      { phoneE164: "+923001234567" },
    );
    assert.equal(completion.identityCompleted, true);
  });

  it("10: email/phone verification do not block routing", () => {
    const step = computeNextStep({
      setupCompletedAt: new Date("2025-01-01"),
      commutePrefs: {
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        leaveAfter: "07:30",
      },
      consentsOk: true,
    });
    assert.notEqual(step, "verify_email");
    assert.notEqual(step, "verify_phone");
    assert.equal(step, "none");
  });

  it("11: consent codes are versioned and explicit", () => {
    assert.deepEqual(REQUIRED_CONSENTS, [
      { code: "terms", version: "v1" },
      { code: "privacy", version: "v1" },
    ]);
  });
});

describe("Phase 11 regression — data integrity", () => {
  it("5: deep JSON merge preserves omitted nested fields (routes/profile)", () => {
    const merged = deepMergeJson(
      { commutePrefs: { days: ["Mon"], cityName: "Karachi" }, driverData: { seatsAvailable: 3 } },
      { driverData: { brand: "Honda" } },
    ) as Record<string, Record<string, unknown>>;
    assert.deepEqual(merged.commutePrefs, { days: ["Mon"], cityName: "Karachi" });
    assert.deepEqual(merged.driverData, { seatsAvailable: 3, brand: "Honda" });
  });

  it("8: corridor promotion fingerprint is idempotent", () => {
    const profile = baseProfile({
      hasVehicle: true,
      driverData: { seatsAvailable: 2 },
    });
    const a = evaluateCorridorPromotion(profile);
    const b = evaluateCorridorPromotion(profile);
    assert.equal(a.eligible, b.eligible);
    if (a.draft && b.draft) {
      assert.equal(
        promotionFingerprintFromDraft(a.draft),
        promotionFingerprintFromDraft(b.draft),
      );
    }
  });
});

describe("Phase 11 regression — authorization & requests", () => {
  it("12–13: ride request transitions and duplicate protection", async () => {
    assert.doesNotThrow(() =>
      assertPendingTransition(RideRequestStatus.pending, RideRequestStatus.accepted),
    );
    assert.throws(() =>
      assertPendingTransition(RideRequestStatus.accepted, RideRequestStatus.declined),
    );
    assert.equal(toPublicRideRequestStatus(RideRequestStatus.declined), "rejected");

    await assert.rejects(() =>
      assertCanCreateRideRequest(
        {
          rideRequest: {
            findFirst: async () => ({ id: "r1", status: RideRequestStatus.pending }),
          },
        },
        { riderAccountId: "u1", dailyRouteId: "route-1" },
      ),
    );
  });

  it("14: websocket channel auth blocks strangers", async () => {
    const prisma = {
      conversation: { findUnique: async () => null },
      rideRequest: { findUnique: async () => null, findFirst: async () => null },
      commuteTrip: { findUnique: async () => null },
    };
    const blocks = { isBlockedEitherWay: async () => false };
    const result = await authorizeRealtimeChannelJoin(prisma, blocks, {
      accountId: "stranger",
      channel: "conversation",
      id: "conv-1",
      launched: true,
    });
    assert.equal(result.ok, false);
  });

  it("15: destructive wipe requires explicit confirmation", () => {
    assert.throws(() => assertDbWipeAllowed({ NODE_ENV: "production" }));
  });
});

describe("Phase 11 regression — launch transition", () => {
  it("launch timezone is Asia/Karachi with explicit calendar boundary", () => {
    const config = readLaunchConfigFromEnv();
    const pre = resolveLaunchState(
      new Date("2026-09-13T18:59:00.000Z"), // 23:59 PKT
      config,
      null,
    );
    const post = resolveLaunchState(
      new Date("2026-09-13T19:00:00.000Z"), // 00:00 PKT 14 Sep
      config,
      null,
    );
    assert.equal(pre.launched, false);
    assert.equal(post.launched, true);
    assert.equal(config.timezone, "Asia/Karachi");
  });
});
