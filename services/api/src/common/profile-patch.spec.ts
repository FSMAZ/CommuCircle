import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applyNicPatch,
  applyOptionalTrimmedString,
  mergeProfileJsonFields,
  shouldApplyHasVehiclePatch,
} from "./profile-patch";

describe("applyOptionalTrimmedString", () => {
  it("skips blank values so existing data is not wiped", () => {
    assert.equal(applyOptionalTrimmedString(""), undefined);
    assert.equal(applyOptionalTrimmedString("   "), undefined);
    assert.equal(applyOptionalTrimmedString(undefined), undefined);
  });

  it("returns trimmed non-empty values", () => {
    assert.equal(applyOptionalTrimmedString("  CommuCircle  "), "CommuCircle");
  });
});

describe("applyNicPatch", () => {
  it("never clears NIC with empty input", () => {
    assert.equal(applyNicPatch(""), undefined);
    assert.equal(applyNicPatch("123"), undefined);
  });

  it("accepts valid NIC updates", () => {
    assert.equal(applyNicPatch("3520212345671"), "3520212345671");
  });
});

describe("mergeProfileJsonFields", () => {
  it("preserves omitted nested commutePrefs fields", () => {
    const merged = mergeProfileJsonFields(
      {
        driverData: null,
        riderData: { preferences: { preferQuiet: true } },
        commutePrefs: {
          employerName: "Old Co",
          days: ["Mon"],
        },
        paymentPrefs: { method: "cash" },
      },
      {
        commutePrefs: { designation: "Engineer" },
      },
    );

    assert.deepEqual(merged.commutePrefs, {
      employerName: "Old Co",
      days: ["Mon"],
      designation: "Engineer",
    });
  });
});

describe("shouldApplyHasVehiclePatch", () => {
  it("blocks Captain downgrade", () => {
    assert.equal(shouldApplyHasVehiclePatch(true, false), false);
  });
});
