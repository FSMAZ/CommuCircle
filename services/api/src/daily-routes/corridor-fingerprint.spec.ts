import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  corridorFingerprint,
  corridorFingerprintFromUpsert,
} from "./corridor-fingerprint";

describe("corridorFingerprint", () => {
  it("matches routes with the same ordered corridor points", () => {
    const home = { lat: 24.86, lng: 67.0 };
    const destination = { lat: 24.9, lng: 67.1 };
    const stops = [{ lat: 24.87, lng: 67.05, sequence: 0 }];
    const a = corridorFingerprintFromUpsert({
      home,
      destination,
      stops,
    });
    const b = corridorFingerprint(home, destination, [
      { lat: 24.87, lng: 67.05 },
    ]);
    assert.equal(a, b);
  });

  it("ignores stop order when fingerprinting", () => {
    const home = { lat: 24.86, lng: 67.0 };
    const destination = { lat: 24.9, lng: 67.1 };
    const a = corridorFingerprintFromUpsert({
      home,
      destination,
      stops: [
        { lat: 24.871, lng: 67.051, sequence: 0 },
        { lat: 24.872, lng: 67.052, sequence: 1 },
      ],
    });
    const b = corridorFingerprintFromUpsert({
      home,
      destination,
      stops: [
        { lat: 24.872, lng: 67.052, sequence: 1 },
        { lat: 24.871, lng: 67.051, sequence: 0 },
      ],
    });
    assert.equal(a, b);
  });
});
