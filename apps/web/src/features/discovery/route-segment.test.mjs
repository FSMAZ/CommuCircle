import assert from "node:assert/strict";
import { test } from "node:test";

import { journeyCaption, storedJourney } from "./route-segment.ts";

const path = [
  { lat: 24.94, lng: 67.2 },
  { lat: 24.92, lng: 67.12 },
  { lat: 24.88, lng: 67.08 },
  { lat: 24.84, lng: 67.02 },
];

test("slices the stored road between the boarding stop and the drop-off", () => {
  const journey = storedJourney({
    path,
    geometrySource: "osrm",
    board: path[1],
    boardIsRouteStart: false,
    alight: path[2],
    alightIsRouteEnd: false,
  });
  assert.equal(journey.road, true);
  assert.equal(journey.fullPath.length, 4);
  assert.equal(journey.segmentPath.length, 2);
  assert.equal(journey.segmentPath[0].lat, path[1].lat);
  assert.ok(journey.segmentMeters > 0);
  assert.ok(journey.segmentMeters < journey.fullPath.length * 20_000);
});

test("boarding and leaving on the same vertex is not a segment", () => {
  const journey = storedJourney({
    path,
    geometrySource: "osrm",
    board: path[1],
    boardIsRouteStart: false,
    alight: path[1],
    alightIsRouteEnd: false,
  });
  assert.equal(journey.segmentPath, null);
  assert.equal(journey.segmentMeters, null);
  assert.equal(journey.fullPath.length, 4);
});

test("a missing polyline does not invent a segment", () => {
  const journey = storedJourney({
    path: null,
    geometrySource: "straight_line",
    board: path[0],
    boardIsRouteStart: true,
    alight: null,
    alightIsRouteEnd: true,
  });
  assert.equal(journey.fullPath, null);
  assert.equal(journey.segmentPath, null);
  assert.equal(journey.segmentMeters, null);
});

test("a guide line is drawn from stored points but not measured as a road", () => {
  const journey = storedJourney({
    path,
    geometrySource: "straight_line",
    board: path[0],
    boardIsRouteStart: true,
    alight: null,
    alightIsRouteEnd: true,
  });
  assert.equal(journey.segmentMeters, null);
  assert.equal(journey.segmentPath.length, 4);
  assert.equal(
    journeyCaption({
      boardAddress: "Nipa Chowrangi",
      alightAddress: "Karsaz",
      segmentMeters: null,
      routeMeters: 12000,
      routeSeconds: 900,
      road: false,
    }),
    "Board at Nipa Chowrangi → leave at Karsaz · saved line is a guide, not a measured road segment",
  );
});

test("a road segment caption uses the sliced distance only", () => {
  assert.equal(
    journeyCaption({
      boardAddress: "Nipa",
      alightAddress: "Karsaz",
      segmentMeters: 9400,
      routeMeters: 20000,
      routeSeconds: 1800,
      road: true,
    }),
    "Board at Nipa → leave at Karsaz · 9.4 km of this saved road · full trip 20.0 km · ≈ 30 min, no live traffic",
  );
});
