import assert from "node:assert/strict";
import { test } from "node:test";
import { geocodingComponentStatus } from "../src/geocoding/geocoding.service";

test("an unset geocoder is disabled, not an outage", () => {
  assert.equal(geocodingComponentStatus("none", false), "disabled");
});

test("a configured geocoder is ok only when its host answers", () => {
  assert.equal(geocodingComponentStatus("photon", true), "ok");
  assert.equal(geocodingComponentStatus("photon", false), "unavailable");
});
