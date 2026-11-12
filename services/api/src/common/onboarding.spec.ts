import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  computeNextStep,
  isScheduleCompleteForRouting,
} from "./onboarding";

describe("isScheduleCompleteForRouting", () => {
  it("grandfathers legacy completed users with top-level schedule days", () => {
    const complete = isScheduleCompleteForRouting({
      setupCompletedAt: new Date("2026-01-01"),
      commutePrefs: {
        days: ["Mon", "Wed", "Fri"],
        leaveAfter: "08:00",
        leaveBefore: "09:00",
      },
    });
    assert.equal(complete, true);
  });

  it("does not grandfather incomplete users without schedule data", () => {
    const incomplete = isScheduleCompleteForRouting({
      setupCompletedAt: null,
      commutePrefs: { days: ["Mon"], leaveAfter: "08:00" },
    });
    assert.equal(incomplete, false);
  });
});

describe("computeNextStep", () => {
  const consentsOk = true;
  const completedAt = new Date("2026-01-01");

  it("routes incomplete users to product onboarding", () => {
    assert.equal(
      computeNextStep({
        setupCompletedAt: null,
        commutePrefs: {},
        consentsOk,
      }),
      "product_onboarding",
    );
  });

  it("keeps completed Circler on none when schedule and consents are satisfied", () => {
    assert.equal(
      computeNextStep({
        setupCompletedAt: completedAt,
        commutePrefs: {
          days: ["Mon", "Tue"],
          leaveAfter: "08:00",
        },
        consentsOk,
      }),
      "none",
    );
  });

  it("keeps completed Captain on none when schedule and consents are satisfied", () => {
    assert.equal(
      computeNextStep({
        setupCompletedAt: completedAt,
        commutePrefs: {
          weeklySchedule: {
            version: 1,
            days: [
              {
                day: "Mon",
                enabled: true,
                departureTime: "08:00",
                returnTime: "18:00",
              },
            ],
            completedAt: "2026-01-01T00:00:00.000Z",
          },
        },
        consentsOk,
      }),
      "none",
    );
  });

  it("does not require email or phone verification steps", () => {
    const next = computeNextStep({
      setupCompletedAt: completedAt,
      commutePrefs: {
        days: ["Mon"],
        leaveAfter: "08:00",
      },
      consentsOk,
    });
    assert.equal(next, "none");
    assert.notEqual(next, "verify_email");
    assert.notEqual(next, "verify_phone");
  });

  it("does not force completed users back into product onboarding", () => {
    assert.notEqual(
      computeNextStep({
        setupCompletedAt: completedAt,
        commutePrefs: {
          days: ["Mon"],
          leaveAfter: "08:00",
        },
        consentsOk,
      }),
      "product_onboarding",
    );
  });

  it("still routes completed users missing consents to accept_consents", () => {
    assert.equal(
      computeNextStep({
        setupCompletedAt: completedAt,
        commutePrefs: {
          days: ["Mon"],
          leaveAfter: "08:00",
        },
        consentsOk: false,
      }),
      "accept_consents",
    );
  });

  it("still routes completed users missing schedule to weekly_schedule", () => {
    assert.equal(
      computeNextStep({
        setupCompletedAt: completedAt,
        commutePrefs: {},
        consentsOk,
      }),
      "weekly_schedule",
    );
  });
});
