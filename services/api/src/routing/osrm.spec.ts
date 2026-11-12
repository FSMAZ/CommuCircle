import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  decodePolyline,
  encodePolyline,
  fallbackDrivingRoute,
} from "./osrm";

describe("polyline codec", () => {
  it("round-trips coordinates", () => {
    const coords: Array<[number, number]> = [
      [67.0, 24.86],
      [67.05, 24.87],
      [67.1, 24.9],
    ];
    const encoded = encodePolyline(coords);
    const decoded = decodePolyline(encoded);
    assert.equal(decoded.length, coords.length);
    assert.equal(decoded[0]?.[0], coords[0]?.[0]);
  });
});

describe("fallbackDrivingRoute", () => {
  it("returns geometry for start → stop → destination", () => {
    const result = fallbackDrivingRoute([
      { lat: 24.86, lng: 67.0 },
      { lat: 24.87, lng: 67.05 },
      { lat: 24.9, lng: 67.1 },
    ]);
    assert.ok(result.encodedPolyline.length > 0);
    assert.ok(result.distanceMeters > 0);
    assert.ok(result.durationSeconds > 0);
    assert.equal(result.provider, "fallback");
  });
});
