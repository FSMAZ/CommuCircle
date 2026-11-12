import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applyCommuteLocationPatch,
  applyOptionalCoordinatePair,
  isValidPakistanCoordinate,
} from "./location-patch";

describe("isValidPakistanCoordinate", () => {
  it("accepts coordinates inside Pakistan", () => {
    assert.equal(isValidPakistanCoordinate(24.86, 67.0), true);
    assert.equal(isValidPakistanCoordinate(31.52, 74.35), true);
  });

  it("rejects coordinates outside Pakistan", () => {
    assert.equal(isValidPakistanCoordinate(40.7, -74.0), false);
    assert.equal(isValidPakistanCoordinate(Number.NaN, 67), false);
  });
});

describe("applyOptionalCoordinatePair", () => {
  it("returns undefined for invalid pairs without throwing", () => {
    assert.equal(applyOptionalCoordinatePair(40, -74), undefined);
    assert.equal(applyOptionalCoordinatePair(undefined, 67), undefined);
  });

  it("returns normalized pair for valid coordinates", () => {
    assert.deepEqual(applyOptionalCoordinatePair(24.86, 67.0), {
      lat: 24.86,
      lng: 67.0,
    });
  });
});

describe("applyCommuteLocationPatch", () => {
  it("preserves textual areas and ignores invalid coordinates", () => {
    assert.deepEqual(
      applyCommuteLocationPatch({
        homeArea: "Malir Cantt",
        workArea: "Saddar",
        homeLat: 24.9,
        homeLng: 67.1,
        workLat: 99,
        workLng: 99,
      }),
      {
        homeArea: "Malir Cantt",
        workArea: "Saddar",
        homeLat: 24.9,
        homeLng: 67.1,
      },
    );
  });

  it("does not clear existing data when coordinates omitted", () => {
    assert.deepEqual(applyCommuteLocationPatch({ homeArea: "Home only" }), {
      homeArea: "Home only",
    });
  });
});
