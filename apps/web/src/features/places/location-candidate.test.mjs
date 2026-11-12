// Run with: pnpm --filter web test   (Node's built-in runner, strips TS types)
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  geocodeItemToCandidate,
  locationCandidateToPlacePoint,
  manualPinCandidate,
  placePointToCandidate,
  relabelPinnedPoint,
} from "./location-candidate.ts";

test("geocodeItemToCandidate keeps the catalogue placeId (stable identity)", () => {
  const candidate = geocodeItemToCandidate({
    source: "catalog",
    placeId: "abc-123",
    name: "NED University",
    address: "NED University, University Road",
    lat: 24.9,
    lng: 67.1,
    category: "university",
  });
  assert.equal(candidate.source, "catalog");
  assert.equal(candidate.placeId, "abc-123");
});

test("geocodeItemToCandidate never invents a placeId for a geocoder result", () => {
  const candidate = geocodeItemToCandidate({
    source: "geocoder",
    placeId: null,
    name: "Some Street",
    address: "Some Street, Karachi",
    lat: 24.8,
    lng: 67.0,
    category: null,
  });
  assert.equal(candidate.placeId, null);
});

test("manualPinCandidate falls back to raw coordinates without a reverse-geocode label", () => {
  const candidate = manualPinCandidate(24.86123, 67.01456, null);
  assert.equal(candidate.source, "manual");
  assert.equal(candidate.placeId, null);
  assert.match(candidate.address, /24\.86123/);
  assert.match(candidate.address, /67\.01456/);
});

test("manualPinCandidate uses the reverse-geocode label when one is available", () => {
  const candidate = manualPinCandidate(24.9, 67.1, "Near NED University");
  assert.equal(candidate.name, "Near NED University");
  assert.equal(candidate.address, "Near NED University");
});

test("locationCandidateToPlacePoint namespaces catalogue ids so they can't collide with legacy ones", () => {
  const point = locationCandidateToPlacePoint({
    source: "catalog",
    placeId: "abc-123",
    name: "NED University",
    address: "NED University, University Road",
    lat: 24.9,
    lng: 67.1,
  });
  assert.equal(point.placeId, "catalog:abc-123");
  assert.equal(point.radiusMeters, 200);
});

test("locationCandidateToPlacePoint keeps placeId null for geocoder/manual candidates", () => {
  const point = locationCandidateToPlacePoint({
    source: "manual",
    placeId: null,
    name: "Pinned location",
    address: "24.90000, 67.10000",
    lat: 24.9,
    lng: 67.1,
  });
  assert.equal(point.placeId, null);
});

test("placePointToCandidate keeps a catalogue id and the stored coordinates", () => {
  const candidate = placePointToCandidate({
    address: "NED University, University Road",
    lat: 24.9,
    lng: 67.1,
    placeId: "catalog:abc-123",
    radiusMeters: 200,
    arrivalTime: null,
  });
  assert.equal(candidate.source, "catalog");
  assert.equal(candidate.placeId, "abc-123");
  assert.equal(candidate.lat, 24.9);
  assert.equal(candidate.lng, 67.1);
});

test("relabelPinnedPoint describes a map pin without moving it", () => {
  const pin = locationCandidateToPlacePoint(manualPinCandidate(24.86, 67.01, null), 250);
  const labeled = relabelPinnedPoint(pin, 24.86, 67.01, "Near Hill Park");
  assert.equal(labeled.lat, 24.86);
  assert.equal(labeled.lng, 67.01);
  assert.equal(labeled.address, "Near Hill Park");
  assert.equal(labeled.placeId, null);
});

test("relabelPinnedPoint ignores a label for a different point", () => {
  const pin = locationCandidateToPlacePoint(manualPinCandidate(24.86, 67.01, null), 250);
  const unchanged = relabelPinnedPoint(pin, 24.9, 67.2, "Somewhere else");
  assert.equal(unchanged, pin);
});

test("locationCandidateToPlacePoint accepts a custom radius", () => {
  const point = locationCandidateToPlacePoint(
    { source: "catalog", placeId: "x", name: "X", address: "X", lat: 1, lng: 2 },
    80,
  );
  assert.equal(point.radiusMeters, 80);
});
