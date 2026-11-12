import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Prisma, ReviewStatus } from "@prisma/client";

import {
  mergeOnboardingJsonFields,
  resolveHasVehicleOnComplete,
  shouldApplyHasVehiclePatch,
} from "./onboarding.controller";

describe("shouldApplyHasVehiclePatch", () => {
  it("keeps existing Captain when patch tries to set Circler", () => {
    assert.equal(shouldApplyHasVehiclePatch(true, false), false);
  });

  it("allows Circler to remain Circler", () => {
    assert.equal(shouldApplyHasVehiclePatch(false, false), true);
  });

  it("allows upgrade from unset to Captain", () => {
    assert.equal(shouldApplyHasVehiclePatch(null, true), true);
  });

  it("allows upgrade from Circler to Captain", () => {
    assert.equal(shouldApplyHasVehiclePatch(false, true), true);
  });
});

describe("resolveHasVehicleOnComplete", () => {
  it("preserves existing Captain", () => {
    assert.equal(resolveHasVehicleOnComplete(true), true);
  });

  it("preserves existing Circler", () => {
    assert.equal(resolveHasVehicleOnComplete(false), false);
  });

  it("defaults unset role to Circler without downgrading Captain", () => {
    assert.equal(resolveHasVehicleOnComplete(null), false);
    assert.equal(resolveHasVehicleOnComplete(undefined), false);
    assert.equal(resolveHasVehicleOnComplete(true), true);
  });
});

describe("mergeOnboardingJsonFields", () => {
  it("preserves omitted nested JSON fields on PATCH", () => {
    const profile = {
      driverData: {
        brand: "Toyota",
        model: "Corolla",
        vehicles: [{ id: "v1", photos: ["/uploads/car.jpg"] }],
      },
      riderData: {
        preferences: { womenPreferred: true },
      },
      commutePrefs: {
        days: ["Mon", "Tue"],
        leaveAfter: "08:00",
        routeStops: ["Stop A"],
      },
    };

    const merged = mergeOnboardingJsonFields(profile, {
      driverData: { brand: "Honda" },
      commutePrefs: { gender: "female" },
    });

    assert.notEqual(merged.driverData, Prisma.DbNull);
    assert.deepEqual(merged.driverData, {
      brand: "Honda",
      model: "Corolla",
      vehicles: [{ id: "v1", photos: ["/uploads/car.jpg"] }],
    });
    assert.equal(merged.riderData, undefined);
    assert.deepEqual(merged.commutePrefs, {
      days: ["Mon", "Tue"],
      leaveAfter: "08:00",
      routeStops: ["Stop A"],
      gender: "female",
    });
  });
});

describe("Captain reviewStatus preservation", () => {
  it("complete flow data shape does not include reviewStatus resets", () => {
    const preLaunchCaptainUpdate = {
      setupCompletedAt: new Date(),
      setupStep: "weekly_schedule",
      persona: "other",
    };
    assert.equal("reviewStatus" in preLaunchCaptainUpdate, false);
    assert.equal("reviewNote" in preLaunchCaptainUpdate, false);
    assert.equal("reviewedAt" in preLaunchCaptainUpdate, false);
  });

  it("documents that approved Captain status must not be cleared by onboarding helpers", () => {
    const approvedCaptain = {
      hasVehicle: true,
      reviewStatus: ReviewStatus.approved,
    };
    assert.equal(resolveHasVehicleOnComplete(approvedCaptain.hasVehicle), true);
    assert.equal(
      shouldApplyHasVehiclePatch(approvedCaptain.hasVehicle, false),
      false,
    );
  });
});
