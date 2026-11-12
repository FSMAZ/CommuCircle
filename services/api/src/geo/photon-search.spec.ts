import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { normalizePhotonFeatures, streetNameNearPin } from "./photon-search";

describe("normalizePhotonFeatures", () => {
  it("keeps a name people use, with the city", () => {
    const [hit] = normalizePhotonFeatures([
      {
        geometry: { coordinates: [67.02, 24.81] },
        properties: {
          osm_id: 1,
          osm_type: "N",
          name: "Clifton",
          city: "Karachi",
          state: "Sindh",
          country: "Pakistan",
        },
      },
    ]);
    assert.equal(hit?.label, "Clifton, Karachi, Pakistan");
    assert.equal(hit?.lat, 24.81);
    assert.equal(hit?.lng, 67.02);
  });

  it("drops plus codes and unnamed roads", () => {
    const hits = normalizePhotonFeatures([
      {
        geometry: { coordinates: [67.01, 24.86] },
        properties: { name: "V262+7FR", city: "Karachi" },
      },
      {
        geometry: { coordinates: [67.05, 24.87] },
        properties: { name: "Unnamed road", city: "Karachi" },
      },
    ]);
    assert.equal(hits.length, 0);
  });
});

describe("streetNameNearPin", () => {
  it("uses a real gali next to the pin and skips a plus code", () => {
    assert.equal(
      streetNameNearPin(
        {
          geometry: { coordinates: [67.14005, 24.83205] },
          properties: { street: "Street 15", osm_key: "highway" },
        },
        24.832,
        67.14,
      ),
      "Street 15",
    );
    assert.equal(
      streetNameNearPin(
        {
          geometry: { coordinates: [67.14, 24.832] },
          properties: { street: "R4JR+J4Q, Sector 34-1" },
        },
        24.832,
        67.14,
      ),
      undefined,
    );
  });
});
