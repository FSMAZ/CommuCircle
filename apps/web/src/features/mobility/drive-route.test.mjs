import assert from "node:assert/strict";
import { test } from "node:test";

import { hexCell, hexKey, zonesForPoints } from "../map/hex-cell.ts";
import {
  DWELL_MS,
  PARTNERS,
  ROAD,
  ROUTE_STOPS,
  cycleMs,
  firstStopWindow,
  poseAt,
} from "./drive-route.ts";

test("the commute starts stopped at Home", () => {
  const pose = poseAt(0);
  assert.equal(pose.status, "stopped");
  assert.equal(pose.place, "Home");
  assert.equal(pose.speed, 0);
  assert.ok(Math.abs(pose.lat - ROUTE_STOPS[0].lat) < 1e-6);
  assert.ok(Math.abs(pose.lng - ROUTE_STOPS[0].lng) < 1e-6);
});

test("a vehicle stays on the stop for the whole wait", () => {
  const early = poseAt(400);
  const late = poseAt(DWELL_MS - 200);
  assert.equal(early.status, "stopped");
  assert.equal(late.status, "stopped");
  assert.equal(early.place, "Home");
  assert.equal(late.place, "Home");
  assert.ok(Math.abs(early.lat - late.lat) < 1e-9);
  assert.ok(Math.abs(early.lng - late.lng) < 1e-9);
});

test("after Home it drives toward Pickup", () => {
  const pose = poseAt(DWELL_MS + 2_000);
  assert.equal(pose.status, "active");
  assert.equal(pose.place, "Pickup");
  assert.ok(pose.speed > 0);
  assert.ok(Math.hypot(pose.lat - ROUTE_STOPS[0].lat, pose.lng - ROUTE_STOPS[0].lng) > 0.00005);
});

test("it stops at Pickup and at Office", () => {
  for (const name of ["Pickup", "Office"]) {
    const window = firstStopWindow(name);
    const pose = poseAt(window.start + 500);
    const stop = ROUTE_STOPS.find((item) => item.name === name);
    assert.equal(pose.status, "stopped");
    assert.equal(pose.place, name);
    assert.equal(pose.speed, 0);
    assert.ok(Math.abs(pose.lat - stop.lat) < 1e-5);
    assert.ok(Math.abs(pose.lng - stop.lng) < 1e-5);
  }
});

test("car, bike, and rickshaw are spread along the same route", () => {
  assert.equal(PARTNERS.length, 3);
  const places = PARTNERS.map((partner) => poseAt(partner.offsetMs));
  const signatures = places.map((pose) => `${pose.place}:${pose.status}:${pose.lat.toFixed(5)}`);
  assert.equal(new Set(signatures).size, 3);
});

test("the loop comes back to Home without a jump in the timetable", () => {
  assert.ok(cycleMs > DWELL_MS * 4);
  const end = poseAt(cycleMs - 50);
  assert.equal(end.status, "active");
  assert.equal(end.place, "Home");
  const restart = poseAt(cycleMs);
  assert.equal(restart.status, "stopped");
  assert.equal(restart.place, "Home");
});

test("every stop sits in a hex of this route", () => {
  const zones = new Set(zonesForPoints(ROAD).map((zone) => zone.id));
  assert.ok(zones.size >= 1);
  for (const stop of ROUTE_STOPS) {
    assert.ok(zones.has(hexKey(hexCell(stop.lat, stop.lng))));
  }
});
