import assert from "node:assert/strict";
import { test } from "node:test";

import { hexKey, hexCell, zonesForPoints, zonesTouch } from "./hex-cell.ts";

test("a pin and a neighbour a short walk away share a cell", () => {
  const a = hexCell(24.86, 67.01);
  const b = hexCell(24.863, 67.012);
  assert.equal(hexKey(a), hexKey(b));
});

test("a point several kilometres away is outside the home circle", () => {
  const home = { lat: 24.86, lng: 67.01 };
  assert.equal(zonesTouch(home, [{ lat: 24.862, lng: 67.012 }]), true);
  assert.equal(zonesTouch(home, [{ lat: 31.52, lng: 74.35 }]), false);
});

test("zones collapse repeated points into one hex", () => {
  const zones = zonesForPoints([
    { lat: 24.86, lng: 67.01 },
    { lat: 24.861, lng: 67.011 },
    { lat: 24.94, lng: 67.2 },
  ]);
  assert.equal(zones.length, 2);
  assert.ok(zones.every((zone) => zone.ring.length >= 6));
});
