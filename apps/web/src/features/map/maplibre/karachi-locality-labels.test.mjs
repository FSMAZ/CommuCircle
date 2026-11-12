import assert from "node:assert/strict";
import { test } from "node:test";

import { KARACHI_LOCALITY_LABELS } from "./karachi-locality-labels.ts";

test("the places people look for are compact Karachi pins", () => {
  const names = new Set(KARACHI_LOCALITY_LABELS.map((place) => place.name));
  for (const name of [
    "Korangi 2.5",
    "Korangi 3",
    "Babar Market",
    "Landhi",
    "Defence",
  ]) {
    assert.equal(names.has(name), true, name);
  }
  for (const place of KARACHI_LOCALITY_LABELS) {
    assert.ok(place.lat > 24.75 && place.lat < 25.05, place.name);
    assert.ok(place.lng > 66.9 && place.lng < 67.45, place.name);
  }
  const korangi = KARACHI_LOCALITY_LABELS.find((place) => place.name === "Korangi 2.5");
  const babar = KARACHI_LOCALITY_LABELS.find((place) => place.name === "Babar Market");
  assert.ok(Math.abs(korangi.lng - babar.lng) > 0.03);
});
