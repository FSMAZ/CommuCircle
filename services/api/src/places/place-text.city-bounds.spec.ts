import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CITY_BOUNDS,
  cityNominatimViewbox,
  cityPhotonBbox,
  isWithinCity,
} from "./place-text";

describe("CITY_BOUNDS city lock", () => {
  it("keeps Karachi pins and rejects Lahore / Islamabad for city=karachi", () => {
    assert.ok(isWithinCity("karachi", 24.86, 67.01)); // Saddar
    assert.ok(isWithinCity("karachi", 24.933, 67.182)); // Malir Cantt / Hanif
    assert.equal(isWithinCity("karachi", 31.52, 74.35), false); // Lahore
    assert.equal(isWithinCity("karachi", 33.68, 73.04), false); // Islamabad
  });

  it("exposes tight envelopes for Lahore and Islamabad", () => {
    assert.ok(CITY_BOUNDS.lahore);
    assert.ok(CITY_BOUNDS.islamabad);
    assert.ok(isWithinCity("lahore", 31.52, 74.35));
    assert.ok(isWithinCity("islamabad", 33.68, 73.04));
  });

  it("builds Photon and Nominatim city boxes", () => {
    const photon = cityPhotonBbox("karachi");
    assert.equal(photon, "66.6,24.7,67.6,25.3");
    const view = cityNominatimViewbox("karachi");
    assert.equal(view, "66.6,25.3,67.6,24.7");
  });
});
