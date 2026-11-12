import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildFinishPatch,
  buildIdentityPatch,
  readCaptainVehicleFromDriverData,
  shouldIncludeHasVehicle,
} from "./onboarding-payload";
import type { OnboardingDraft } from "./types";

const baseDraft: OnboardingDraft = {
  step: "identity",
  completed: false,
  avatarUrl: null,
  fullName: "Ali Khan",
  phoneE164: "+923001234567",
  phoneVerified: false,
  persona: "employee",
  hasVehicle: false,
  driverData: {
    brand: "Toyota",
    model: "Corolla",
    registrationNumber: "ABC-123",
  },
  riderData: { preferences: { preferQuiet: true } },
  commutePrefs: {
    days: ["Mon"],
    leaveAfter: "08:00",
    routeStops: ["FTC"],
  },
  homeArea: "Home",
  workArea: "Office",
  nic: null,
  notificationsEnabled: true,
};

describe("shouldIncludeHasVehicle", () => {
  it("never emits hasVehicle false from helpers", () => {
    assert.equal(shouldIncludeHasVehicle(false), false);
    assert.equal(shouldIncludeHasVehicle(null), false);
    assert.equal(shouldIncludeHasVehicle(true), true);
  });
});

describe("buildIdentityPatch", () => {
  it("preserves existing riderData and does not send hasVehicle false", () => {
    const patch = buildIdentityPatch(baseDraft, {
      fullName: "Ali Khan",
      phoneE164: "+923001234567",
      persona: "employee",
      nic: "3520212345671",
      employerName: "CommuCircle",
      designation: "Engineer",
      avatarUrl: null,
    }, null);

    assert.equal("hasVehicle" in patch, false);
    assert.equal(patch.nic, "3520212345671");
    assert.deepEqual(
      (patch.commutePrefs as { employerName?: string }).employerName,
      "CommuCircle",
    );
  });

  it("merges captain vehicle fields without wiping existing driverData keys", () => {
    const captainDraft = { ...baseDraft, hasVehicle: true as const };
    const patch = buildIdentityPatch(
      captainDraft,
      {
        fullName: "Ali Khan",
        phoneE164: "+923001234567",
        persona: "employee",
        nic: "3520212345671",
        employerName: "CommuCircle",
        designation: "Engineer",
        avatarUrl: null,
      },
      {
        brand: "Honda",
        model: "City",
        color: "White",
        registrationNumber: "LEA-1234",
        seatsAvailable: 3,
      },
    );

    assert.deepEqual(patch.driverData, {
      brand: "Honda",
      model: "City",
      color: "White",
      registrationNumber: "LEA-1234",
      seatsAvailable: 3,
      vehicleType: "sedan",
    });
  });
});

describe("buildFinishPatch", () => {
  it("does not downgrade existing Captain", () => {
    const captainDraft = { ...baseDraft, hasVehicle: true as const };
    const patch = buildFinishPatch(captainDraft, {
      homeArea: "Home",
      workArea: "Office",
      commutePrefs: { days: ["Mon"], leaveAfter: "08:00" },
      companyAsRider: "mix",
      companyAsDriver: "mix",
      persona: "employee",
      nic: "3520212345671",
      vehicle: readCaptainVehicleFromDriverData(captainDraft.driverData),
    });

    assert.equal("hasVehicle" in patch, false);
    assert.ok(patch.driverData);
  });

  it("omits driverData for Circler finish", () => {
    const patch = buildFinishPatch(baseDraft, {
      homeArea: "Home",
      workArea: "Office",
      commutePrefs: { days: ["Mon"], leaveAfter: "08:00" },
      companyAsRider: "mix",
      persona: "employee",
      nic: "3520212345671",
      vehicle: null,
    });

    assert.equal("hasVehicle" in patch, false);
    assert.equal("driverData" in patch, false);
    assert.deepEqual(patch.riderData, {
      preferences: { preferQuiet: true, womenPreferred: false },
    });
  });
});
