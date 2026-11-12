import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AccountRole,
  OnboardingState,
  ReviewStatus,
  type Account,
  type Profile,
} from "@prisma/client";

import { computeNextStep, toMeResponse } from "./onboarding";
import {
  getLaunchStateForAccount,
  resetLaunchConfigCache,
} from "./launch-context";
import { karachiInstant } from "../../../../packages/domain/src/launch";

function profile(overrides: Partial<Profile> = {}): Profile {
  return {
    accountId: "acct-1",
    displayName: "Member",
    avatarUrl: null,
    persona: null,
    hasVehicle: false,
    driverData: null,
    riderData: null,
    commutePrefs: {
      days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      weeklyScheduleCompletedAt: "2026-01-01T00:00:00.000Z",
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
    driverSetupStep: null,
    driverSetupCompletedAt: null,
    riderSetupStep: null,
    riderSetupCompletedAt: new Date("2026-01-01"),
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
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    ...overrides,
  };
}

function account(overrides: Partial<Account> = {}): Account {
  return {
    id: "acct-1",
    email: "member@example.com",
    passwordHash: "hash",
    role: AccountRole.user,
    phoneE164: null,
    emailVerifiedAt: new Date(),
    phoneVerifiedAt: null,
    onboardingState: OnboardingState.completed,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    ...overrides,
  };
}

describe("post-launch routing for existing users", () => {
  const consents = new Set(["terms:v1", "privacy:v1"]);
  const afterLaunch = karachiInstant("2026-09-14", "09:00");

  it("completed Circler gets launched state after calendar launch", () => {
    const me = toMeResponse(account(), profile({ hasVehicle: false }), consents);
    const launch = getLaunchStateForAccount(account(), afterLaunch);
    assert.equal(launch.launched, true);
    assert.equal(me.nextStep, "none");
    assert.equal(me.hasVehicle, false);
  });

  it("completed Captain gets launched state after calendar launch", () => {
    const me = toMeResponse(
      account({ email: "captain@example.com" }),
      profile({
        hasVehicle: true,
        driverSetupCompletedAt: new Date("2026-01-02"),
        reviewStatus: ReviewStatus.approved,
      }),
      consents,
    );
    const launch = getLaunchStateForAccount(account(), afterLaunch);
    assert.equal(launch.launched, true);
    assert.equal(me.nextStep, "none");
    assert.equal(me.hasVehicle, true);
  });

  it("incomplete user keeps progress via nextStep only", () => {
    const me = toMeResponse(
      account(),
      profile({
        setupCompletedAt: null,
        commutePrefs: null,
        hasVehicle: null,
      }),
      new Set(),
    );
    assert.notEqual(me.nextStep, "none");
    assert.equal(me.setupCompleted, false);
  });

  it("pre-launch user with legacy schedule stays complete without re-onboarding", () => {
    const me = toMeResponse(
      account(),
      profile({
        commutePrefs: {
          days: ["Mon", "Wed", "Fri"],
          routeStops: ["Clifton"],
          weeklyScheduleCompletedAt: "2026-01-01T00:00:00.000Z",
        },
      }),
      consents,
    );
    assert.equal(me.nextStep, "none");
    assert.equal(me.weeklyScheduleCompleted, true);
  });
});

describe("toMeResponse launch field", () => {
  it("uses per-account launch resolver for admin preview", () => {
    resetLaunchConfigCache();
    const prev = process.env.COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED;
    process.env.COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED = "true";
    try {
      const beforeLaunch = karachiInstant("2026-09-01", "10:00");
      const adminAccount = account({
        id: "admin-1",
        role: AccountRole.admin,
        email: "admin@commucircle.local",
      });
      const launch = getLaunchStateForAccount(adminAccount, beforeLaunch);
      assert.equal(launch.launched, true);
      assert.equal(launch.previewActive, true);

      const memberLaunch = getLaunchStateForAccount(account(), beforeLaunch);
      assert.equal(memberLaunch.launched, false);
    } finally {
      resetLaunchConfigCache();
      if (prev === undefined) delete process.env.COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED;
      else process.env.COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED = prev;
    }
  });
});

describe("computeNextStep does not reset completed users", () => {
  it("returns none for completed Circler with schedule", () => {
    const step = computeNextStep({
      setupCompletedAt: new Date(),
      commutePrefs: {
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        weeklyScheduleCompletedAt: "2026-01-01T00:00:00.000Z",
      },
      consentsOk: true,
    });
    assert.equal(step, "none");
  });
});
