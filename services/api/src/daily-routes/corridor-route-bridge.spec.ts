import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Profile } from "@prisma/client";

import {
  buildSafeProfileCorridorPatch,
  previewCorridorRouteFromProfile,
} from "./corridor-route-bridge";

const baseProfile = {
  accountId: "a",
  displayName: "Test",
  avatarUrl: null,
  persona: null,
  hasVehicle: true,
  driverData: null,
  riderData: null,
  commutePrefs: null,
  paymentPrefs: null,
  homeArea: "Malir Cantt",
  workArea: "Saddar",
  homeLat: null,
  homeLng: null,
  workLat: null,
  workLng: null,
  commutePrefs: {
    cityName: "Karachi",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  } as Profile["commutePrefs"],
  notificationsEnabled: null,
  notificationCategories: null,
  setupStep: null,
  setupCompletedAt: new Date(),
  driverSetupStep: null,
  driverSetupCompletedAt: new Date(),
  riderSetupStep: null,
  riderSetupCompletedAt: null,
  detailsSetupCompletedAt: new Date(),
  identityCompletedAt: null,
  nicSubmittedAt: null,
  nic: null,
  reviewStatus: "not_required",
  reviewNote: null,
  reviewedAt: null,
  reviewedById: null,
  reportedAt: null,
  reportNote: null,
  createdAt: new Date(),
  updatedAt: new Date(),
} satisfies Profile;

describe("buildSafeProfileCorridorPatch", () => {
  it("does not overwrite existing corridor text", () => {
    const patch = buildSafeProfileCorridorPatch(baseProfile, {
      home: { address: "New Home", lat: 1, lng: 2 },
      destination: { address: "New Office", lat: 3, lng: 4 },
      seatsAvailable: 3,
    });
    assert.equal("homeArea" in patch, false);
    assert.equal("workArea" in patch, false);
  });

  it("fills empty corridor fields only", () => {
    const patch = buildSafeProfileCorridorPatch(
      { ...baseProfile, homeArea: null, workArea: null, driverData: {} },
      {
        home: { address: "Home", lat: 1, lng: 2 },
        destination: { address: "Office", lat: 3, lng: 4 },
        seatsAvailable: 3,
      },
    );
    assert.equal(patch.homeArea, "Home");
    assert.equal(patch.workArea, "Office");
  });
});

describe("previewCorridorRouteFromProfile", () => {
  it("builds an idempotent draft from profile corridor text", () => {
    const preview = previewCorridorRouteFromProfile(baseProfile);
    assert.equal(preview.eligible, true);
    assert.ok(preview.draft?.home.address);
    assert.ok(preview.draft?.destination.address);
  });

  it("returns ineligible when corridor text missing", () => {
    const preview = previewCorridorRouteFromProfile({
      ...baseProfile,
      homeArea: null,
      workArea: null,
      driverData: {},
    });
    assert.equal(preview.eligible, false);
  });
});
