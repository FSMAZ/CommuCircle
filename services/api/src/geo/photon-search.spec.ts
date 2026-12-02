import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  houseNumberNearPin,
  normalizePhotonFeatures,
  placeNameNearPin,
  streetNameNearPin,
} from "./photon-search";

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

describe("placeNameNearPin", () => {
  it("returns a named amenity only when the pin is on it", () => {
    assert.equal(
      placeNameNearPin(
        {
          geometry: { coordinates: [67.156, 24.8345] },
          properties: {
            osm_key: "amenity",
            name: "Mustufa Masjid",
          },
        },
        24.8345,
        67.156,
      ),
      "Mustufa Masjid",
    );
    assert.equal(
      placeNameNearPin(
        {
          geometry: { coordinates: [67.156, 24.8345] },
          properties: {
            osm_key: "amenity",
            name: "Mustufa Masjid",
          },
        },
        24.8355,
        67.157,
      ),
      undefined,
    );
  });

  it("prefers a house number over a nearby place name", () => {
    assert.equal(
      placeNameNearPin(
        {
          geometry: { coordinates: [67.1541, 24.8336] },
          properties: {
            type: "house",
            housenumber: "B178",
            street: "Street 1",
            name: "Some Office",
            osm_key: "office",
          },
        },
        24.8336,
        67.1541,
      ),
      "B178 Street 1",
    );
    assert.equal(
      houseNumberNearPin(
        {
          geometry: { coordinates: [67.1541, 24.8336] },
          properties: { housenumber: "B178", street: "Street 1" },
        },
        24.8336,
        67.1541,
      ),
      "B178 Street 1",
    );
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

  it("prefers house number + street when OSM has both", () => {
    assert.equal(
      streetNameNearPin(
        {
          geometry: { coordinates: [67.154, 24.8335] },
          properties: {
            housenumber: "C-243",
            street: "Street Number 1",
            type: "house",
          },
        },
        24.8335,
        67.154,
      ),
      "C-243 Street Number 1",
    );
    assert.equal(
      streetNameNearPin(
        {
          geometry: { coordinates: [67.154, 24.8335] },
          properties: {
            housenumber: "street number 1",
            street: "Sector Road",
          },
        },
        24.8335,
        67.154,
      ),
      "Sector Road",
    );
  });
});
