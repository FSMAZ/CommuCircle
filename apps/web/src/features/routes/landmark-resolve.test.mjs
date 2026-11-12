import assert from "node:assert/strict";
import { test } from "node:test";

import { noteOnConfirmedPin } from "./confirmed-pin.ts";

test("a typed landmark stays on the confirmed pin", () => {
  const pin = noteOnConfirmedPin(
    { lat: 24.9435, lng: 67.2098, address: "Malir Cantt, Karachi" },
    "Gate 6",
    180,
  );
  assert.equal(pin.lat, 24.9435);
  assert.equal(pin.lng, 67.2098);
  assert.equal(pin.note, "Gate 6");
  assert.equal(pin.address, "Gate 6, Malir Cantt, Karachi");
});

test("two different notes do not invent two coordinates", () => {
  const area = { lat: 24.9435, lng: 67.2098, address: "Malir Cantt, Karachi" };
  const gate6 = noteOnConfirmedPin(area, "Gate 6", 180);
  const gate5 = noteOnConfirmedPin(area, "Gate 5", 180);
  assert.equal(gate6.lat, gate5.lat);
  assert.equal(gate6.lng, gate5.lng);
  assert.notEqual(gate6.note, gate5.note);
});
