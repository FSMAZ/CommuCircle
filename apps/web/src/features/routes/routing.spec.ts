import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildWaypoints } from "./route-waypoints";
import type { RouteDraft } from "./types";

const baseDraft: RouteDraft = {
  name: "",
  home: {
    address: "Start",
    lat: 24.86,
    lng: 67.0,
    radiusMeters: 200,
  },
  destination: {
    address: "End",
    lat: 24.9,
    lng: 67.1,
    radiusMeters: 200,
  },
  stops: [],
  seatsAvailable: 2,
  routeKind: "fixed",
  scheduleMode: "weekdays",
  scheduleDays: ["Mon"],
  encodedPolyline: null,
  distanceMeters: null,
  durationSeconds: null,
};

describe("buildWaypoints", () => {
  it("builds start → destination", () => {
    assert.deepEqual(buildWaypoints(baseDraft), [
      { lat: 24.86, lng: 67.0 },
      { lat: 24.9, lng: 67.1 },
    ]);
  });

  it("builds start → stop → destination", () => {
    const waypoints = buildWaypoints({
      ...baseDraft,
      stops: [
        {
          clientId: "1",
          kind: "pickup",
          address: "Stop",
          lat: 24.87,
          lng: 67.05,
          radiusMeters: 200,
          optional: false,
        },
      ],
    });
    assert.deepEqual(waypoints, [
      { lat: 24.86, lng: 67.0 },
      { lat: 24.87, lng: 67.05 },
      { lat: 24.9, lng: 67.1 },
    ]);
  });
});
