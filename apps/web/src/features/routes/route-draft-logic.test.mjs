import assert from "node:assert/strict";
import { test } from "node:test";

import {
  addDraftStop,
  MAX_ROUTE_STOPS,
  moveDraftStop,
  relocateDraftStop,
  removeDraftStop,
  reorderDraftStop,
  replaceDraftStop,
} from "./route-draft-logic.ts";

const home = { address: "Home", lat: 24.94, lng: 67.2, radiusMeters: 200 };
const destination = { address: "Work", lat: 24.85, lng: 67.01, radiusMeters: 200 };
const anchors = { home, destination };

function place(lat, lng, address = "Stop") {
  return { address, lat, lng, radiusMeters: 200, placeId: null, arrivalTime: null, note: null };
}

test("adds a pickup ahead of drop-offs and keeps its id", () => {
  const first = addDraftStop([], "dropoff", place(24.9, 67.1), anchors, "d1");
  assert.equal(first.ok, true);
  const second = addDraftStop(first.stops, "pickup", place(24.92, 67.12), anchors, "p1");
  assert.equal(second.ok, true);
  assert.deepEqual(
    second.stops.map((stop) => stop.clientId),
    ["p1", "d1"],
  );
  assert.equal(second.stops[0].kind, "pickup");
});

test("stops follow the journey instead of turning back", () => {
  const first = addDraftStop([], "pickup", place(24.86, 67.03, "Near work"), anchors, "late");
  const second = addDraftStop(first.stops, "pickup", place(24.93, 67.16, "Near home"), anchors, "early");
  assert.equal(second.ok, true);
  assert.deepEqual(
    second.stops.map((stop) => stop.clientId),
    ["early", "late"],
  );
});

test("refuses a duplicate and a 21st stop", () => {
  const added = addDraftStop([], "pickup", place(24.9, 67.1), anchors, "p1");
  const duplicate = addDraftStop(added.stops, "pickup", place(24.9001, 67.1001), anchors, "p2");
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.stops.length, 1);

  let stops = [];
  for (let i = 0; i < MAX_ROUTE_STOPS; i += 1) {
    const change = addDraftStop(stops, "pickup", place(24.7 + i * 0.01, 67.0), anchors, `p${i}`);
    assert.equal(change.ok, true);
    stops = change.stops;
  }
  const overflow = addDraftStop(stops, "pickup", place(24.6, 67.2), anchors, "extra");
  assert.equal(overflow.ok, false);
  assert.match(overflow.message, /20/);
});

test("reorder and remove keep sequence and identity", () => {
  let stops = addDraftStop([], "pickup", place(24.91, 67.11), anchors, "p1").stops;
  stops = addDraftStop(stops, "pickup", place(24.9, 67.1), anchors, "p2").stops;
  stops = addDraftStop(stops, "dropoff", place(24.88, 67.08), anchors, "d1").stops;

  const moved = moveDraftStop(stops, "p2", -1);
  assert.equal(moved.ok, true);
  assert.deepEqual(
    moved.stops.map((stop) => stop.clientId),
    ["p2", "p1", "d1"],
  );
  const blocked = moveDraftStop(moved.stops, "p1", 1);
  assert.equal(blocked.ok, false);

  const dragged = reorderDraftStop(moved.stops, "p1", "p2");
  assert.equal(dragged.ok, true);
  assert.equal(dragged.stops[0].clientId, "p1");

  const replaced = replaceDraftStop(dragged.stops, "p1", place(24.93, 67.14, "New gate"), anchors);
  assert.equal(replaced.ok, true);
  assert.equal(replaced.stops[0].clientId, "p1");
  assert.equal(replaced.stops[0].address, "New gate");

  const relocated = relocateDraftStop(replaced.stops, "d1", { lat: 24.87, lng: 67.05 }, anchors);
  assert.equal(relocated.ok, true);
  assert.equal(relocated.stops.find((stop) => stop.clientId === "d1").lat, 24.87);

  const removed = removeDraftStop(relocated.stops, "p2");
  assert.deepEqual(
    removed.stops.map((stop) => stop.clientId),
    ["p1", "d1"],
  );
});
