import assert from "node:assert/strict";
import { test } from "node:test";
import { haversineMeters } from "../src/discovery/geo";
import { chooseAlight, fuzzAreaPoint } from "../src/discovery/route-preview";

const HOME = { lat: 24.9435, lng: 67.2098 };

test("a fuzzed home stays in the area and is not the exact pin", () => {
  const fuzzed = fuzzAreaPoint(HOME, "route-1:home");
  const again = fuzzAreaPoint(HOME, "route-1:home");
  const meters = haversineMeters(HOME, fuzzed);
  assert.ok(meters >= 100 && meters <= 300);
  assert.deepEqual(fuzzed, again);
  assert.notDeepEqual(fuzzAreaPoint(HOME, "route-1:home"), fuzzAreaPoint(HOME, "route-2:home"));
});

test("alight is the stop nearest the rider destination, not the boarding stop", () => {
  const alight = chooseAlight({
    stops: [
      {
        id: "board",
        kind: "pickup",
        address: "Nipa",
        lat: 24.92,
        lng: 67.09,
        arrivalTime: "08:10",
        sequence: 0,
      },
      {
        id: "leave",
        kind: "dropoff",
        address: "Karsaz",
        lat: 24.86,
        lng: 67.07,
        arrivalTime: "08:40",
        sequence: 1,
      },
    ],
    destinationAddress: "Clifton",
    destination: { lat: 24.81, lng: 67.03 },
    riderDestination: { lat: 24.862, lng: 67.071 },
    board: { lat: 24.92, lng: 67.09 },
  });
  assert.equal(alight.kind, "stop");
  assert.equal(alight.address, "Karsaz");
  assert.equal(alight.lat, 24.86);
});

test("the private route end is chosen without publishing its coordinate", () => {
  const alight = chooseAlight({
    stops: [
      {
        id: "board",
        kind: "pickup",
        address: "Nipa",
        lat: 24.92,
        lng: 67.09,
        arrivalTime: null,
        sequence: 0,
      },
    ],
    destinationAddress: "Clifton",
    destination: { lat: 24.81, lng: 67.03 },
    riderDestination: { lat: 24.812, lng: 67.031 },
    board: { lat: 24.92, lng: 67.09 },
  });
  assert.equal(alight.kind, "end");
  assert.equal(alight.lat, null);
  assert.equal(alight.address, "Clifton");
});
