// Run with: pnpm --filter web test   (Node's built-in runner, strips TS types)
import assert from "node:assert/strict";
import { test } from "node:test";

import { decodePolyline, encodePolyline, resolveRoutePath } from "./polyline.ts";

// Reference vector from Google's "Encoded Polyline Algorithm Format" docs.
const GOOGLE_POINTS = [
  { lat: 38.5, lng: -120.2 },
  { lat: 40.7, lng: -120.95 },
  { lat: 43.252, lng: -126.453 },
];
const GOOGLE_ENCODED = "_p~iF~ps|U_ulLnnqC_mqNvxq`@";

test("encodes Google's reference vector", () => {
  assert.equal(encodePolyline(GOOGLE_POINTS), GOOGLE_ENCODED);
});

test("decodes Google's reference vector", () => {
  assert.deepEqual(decodePolyline(GOOGLE_ENCODED), GOOGLE_POINTS);
});

test("round-trips Karachi coordinates at 5-decimal precision", () => {
  const karachi = [
    { lat: 24.9435, lng: 67.2098 }, // Malir Cantt (legacy catalogue point)
    { lat: 24.87, lng: 67.09 },
    { lat: 24.8607, lng: 67.0011 },
  ];
  assert.deepEqual(decodePolyline(encodePolyline(karachi)), karachi);
});

test("rounds beyond 5 decimals like Google's encoder", () => {
  const decoded = decodePolyline(encodePolyline([{ lat: 24.123456, lng: 67.987654 }]));
  assert.deepEqual(decoded, [{ lat: 24.12346, lng: 67.98765 }]);
});

test("handles empty input", () => {
  assert.equal(encodePolyline([]), "");
  assert.deepEqual(decodePolyline(""), []);
});

test("throws on truncated input", () => {
  assert.throws(() => decodePolyline("_p~iF~ps|U_"));
});

test("draws a stored polyline and falls back when it is missing or broken", () => {
  const stored = encodePolyline([
    { lat: 24.9435, lng: 67.2098 },
    { lat: 24.87, lng: 67.05 },
    { lat: 24.8489, lng: 67.0011 },
  ]);
  const fallback = [
    { lat: 24.9435, lng: 67.2098 },
    { lat: 24.8489, lng: 67.0011 },
  ];
  const road = resolveRoutePath(stored, fallback);
  assert.equal(road.road, true);
  assert.equal(road.path.length, 3);
  const guide = resolveRoutePath(null, fallback);
  assert.equal(guide.road, false);
  assert.equal(guide.path.length, 2);
  const broken = resolveRoutePath("_p~iF~ps|U_", fallback);
  assert.equal(broken.road, false);
});
