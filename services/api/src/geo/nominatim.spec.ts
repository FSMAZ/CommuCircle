import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formatPinAddress,
  isCoarseSectorLabel,
  looksLikeHouseLabel,
  mergeStreetIntoLabel,
  normalizeNominatimResult,
  normalizeNominatimResults,
  normalizeNominatimReverse,
} from "./nominatim";

describe("normalizeNominatimResult", () => {
  it("normalizes address fields into a concise Pakistan label", () => {
    const result = normalizeNominatimResult({
      place_id: 123,
      lat: "24.8607",
      lon: "67.0011",
      display_name: "Saddar, Karachi, Sindh, Pakistan",
      address: {
        suburb: "Saddar",
        city: "Karachi",
        state: "Sindh",
        country: "Pakistan",
      },
    });
    assert.ok(result);
    assert.equal(result?.label, "Saddar, Karachi, Sindh, Pakistan");
    assert.equal(result?.lat, 24.8607);
    assert.equal(result?.source, "nominatim");
  });

  it("returns null for invalid coordinates", () => {
    assert.equal(
      normalizeNominatimResult({
        place_id: 1,
        lat: "bad",
        lon: "67",
        display_name: "Nowhere",
      }),
      null,
    );
  });
});

describe("formatPinAddress", () => {
  it("uses the sector instead of Karachi Division", () => {
    const formatted = formatPinAddress({
      residential: "Korangi Sector 34-1",
      neighbourhood: "Korangi",
      town: "Korangi Town",
      suburb: "Korangi",
      city: "Karachi Division",
      state: "Sindh",
      country: "Pakistan",
    });
    assert.equal(formatted.label, "Korangi Sector 34-1, Karachi");
    assert.equal(formatted.hasStreet, false);
    assert.equal(formatted.hasPoi, false);
  });

  it("puts a mosque / amenity name ahead of the sector", () => {
    const formatted = formatPinAddress(
      {
        amenity: "Mustufa Masjid",
        residential: "Korangi Sector 35/A",
        city: "Karachi Division",
      },
      { name: "Mustufa Masjid", category: "amenity", type: "place_of_worship" },
    );
    assert.equal(
      formatted.label,
      "Mustufa Masjid, Korangi Sector 35/A, Karachi",
    );
    assert.equal(formatted.hasPoi, true);
  });

  it("keeps the gali and the neighbourhood, and drops the division", () => {
    const formatted = formatPinAddress({
      road: "Amir Khuro Crescent",
      neighbourhood: "Old Clifton",
      town: "Saddar Town",
      city_district: "Karachi District",
      city: "Karachi Division",
      state: "Sindh",
    });
    assert.equal(
      formatted.label,
      "Amir Khuro Crescent, Old Clifton, Karachi",
    );
    assert.equal(formatted.hasStreet, true);
  });

  it("keeps a house number and ignores a plus-code street", () => {
    assert.equal(
      formatPinAddress({
        house_number: "12",
        road: "Street 4",
        residential: "Korangi Sector 33",
        city: "Karachi Division",
      }).label,
      "12 Street 4, Korangi Sector 33, Karachi",
    );
    assert.equal(
      formatPinAddress({
        road: "R4JR+J4Q",
        residential: "Korangi Sector 34-1",
        suburb: "Korangi",
        city: "Karachi Division",
      }).label,
      "Korangi Sector 34-1, Karachi",
    );
  });

  it("adds a nearby named gali without repeating the sector", () => {
    const base = formatPinAddress({
      residential: "Korangi Sector 34-1",
      city: "Karachi Division",
    }).label;
    assert.equal(
      mergeStreetIntoLabel(base, "Street 15"),
      "Street 15, Korangi Sector 34-1, Karachi",
    );
    assert.equal(mergeStreetIntoLabel(base, "Korangi"), base);
  });

  it("marks house numbers and keeps them out of coarse sector labels", () => {
    const withHouse = formatPinAddress({
      house_number: "B178",
      road: "Street 1",
      residential: "Korangi Sector 35/A",
      city: "Karachi Division",
    });
    assert.equal(withHouse.hasHouse, true);
    assert.equal(looksLikeHouseLabel("B178 Street 1"), true);
    assert.equal(looksLikeHouseLabel("Mustufa Masjid"), false);
    assert.equal(isCoarseSectorLabel("B178 Street 1, Korangi Sector 35/A, Karachi"), false);
    assert.equal(isCoarseSectorLabel("Korangi Sector 35/A, Karachi"), true);
  });
});

describe("normalizeNominatimReverse", () => {
  it("keeps the house pin instead of the area centre", () => {
    const result = normalizeNominatimReverse(
      {
        place_id: 9,
        lat: "24.8000",
        lon: "67.1000",
        display_name: "Korangi, Karachi Division, Sindh, Pakistan",
        address: {
          suburb: "Korangi",
          city: "Karachi Division",
          state: "Sindh",
        },
      },
      { lat: 24.832, lng: 67.14 },
    );
    assert.equal(result?.lat, 24.832);
    assert.equal(result?.lng, 67.14);
    assert.equal(result?.label, "Korangi, Karachi");
  });
});

describe("normalizeNominatimResults", () => {
  it("deduplicates repeated suggestions", () => {
    const base = {
      place_id: 1,
      lat: "24.86",
      lon: "67.00",
      display_name: "A, Karachi, Pakistan",
      address: { suburb: "A", city: "Karachi" },
    };
    const results = normalizeNominatimResults([
      base,
      { ...base, place_id: 2 },
    ]);
    assert.equal(results.length, 1);
  });
});
