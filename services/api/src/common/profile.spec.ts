import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ReviewStatus } from "@prisma/client";

import {
  computeProfileCompletion,
  hasBasicIdentity,
  maybeMarkNicSubmitted,
} from "./profile";

const baseProfile = {
  accountId: "00000000-0000-0000-0000-000000000001",
  displayName: "Ali Khan",
  avatarUrl: null,
  persona: "employee",
  hasVehicle: false,
  driverData: null,
  riderData: null,
  commutePrefs: { days: ["Mon"], leaveAfter: "08:00" },
  paymentPrefs: null,
  homeArea: "Home",
  workArea: "Office",
  notificationsEnabled: true,
  setupStep: null,
  setupCompletedAt: new Date("2026-01-01"),
  driverSetupStep: null,
  driverSetupCompletedAt: null,
  riderSetupStep: null,
  riderSetupCompletedAt: null,
  detailsSetupCompletedAt: null,
  identityCompletedAt: null,
  nicSubmittedAt: null,
  nic: null,
  reviewStatus: ReviewStatus.not_required,
  reviewNote: null,
  reviewedAt: null,
  reviewedById: null,
  reportedAt: null,
  reportNote: null,
  notificationCategories: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("computeProfileCompletion", () => {
  it("grandfathers existing completed Circlers without new fields", () => {
    const completion = computeProfileCompletion(baseProfile, {
      phoneE164: "+923001234567",
    });

    assert.equal(completion.setupCompleted, true);
    assert.equal(completion.identityCompleted, true);
    assert.ok(completion.suggestedNext.includes("nic"));
  });

  it("keeps existing Captain valid without vehicle details in profile phase", () => {
    const captain = {
      ...baseProfile,
      hasVehicle: true,
      reviewStatus: ReviewStatus.approved,
      nic: "3520212345671",
      nicSubmittedAt: new Date(),
    };
    const completion = computeProfileCompletion(captain, {
      phoneE164: "+923001234567",
    });

    assert.equal(completion.identityCompleted, true);
    assert.equal(completion.nicOnFile, true);
  });

  it("does not require NIC for basic identity readiness", () => {
    assert.equal(
      hasBasicIdentity(baseProfile, { phoneE164: "+923001234567" }),
      true,
    );
  });
});

describe("maybeMarkNicSubmitted", () => {
  it("does not reset timestamp when NIC unchanged", () => {
    const existing = new Date("2026-01-01");
    assert.equal(
      maybeMarkNicSubmitted(
        { nic: "3520212345671", nicSubmittedAt: existing },
        "3520212345671",
      ),
      undefined,
    );
  });
});

describe("Captain reviewStatus preservation", () => {
  it("profile completion logic does not mutate review fields", () => {
    const captain = {
      ...baseProfile,
      hasVehicle: true,
      reviewStatus: ReviewStatus.approved,
    };
    const completion = computeProfileCompletion(captain, {
      phoneE164: "+923001234567",
    });
    assert.equal("reviewStatus" in completion, false);
    assert.equal(captain.reviewStatus, ReviewStatus.approved);
  });
});
