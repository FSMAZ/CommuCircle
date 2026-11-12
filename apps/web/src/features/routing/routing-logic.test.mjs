import assert from "node:assert/strict";
import { test } from "node:test";

import { routePillText, routePointsKey } from "./routing-logic.ts";

test("five-decimal rounding keeps a one-metre nudge on the same key", () => {
  const a = routePointsKey([{ lat: 24.94351, lng: 67.20981 }]);
  const b = routePointsKey([{ lat: 24.943514, lng: 67.209814 }]);
  assert.equal(a, b);
});

test("a real move changes the key", () => {
  const a = routePointsKey([{ lat: 24.9435, lng: 67.2098 }]);
  const b = routePointsKey([{ lat: 24.95, lng: 67.2098 }]);
  assert.notEqual(a, b);
});

test("labels a free-flow road route without claiming traffic", () => {
  assert.equal(
    routePillText({ phase: "ok", hadRoute: false, distanceKm: 28, durationMinutes: 35 }),
    "28.0 km · ≈ 35 min, no live traffic",
  );
});

test("names loading, a missing road, and a disabled engine", () => {
  assert.equal(
    routePillText({ phase: "loading", hadRoute: false, distanceKm: null, durationMinutes: null }),
    "Calculating route…",
  );
  assert.equal(
    routePillText({ phase: "loading", hadRoute: true, distanceKm: null, durationMinutes: null }),
    "Updating route…",
  );
  assert.equal(
    routePillText({ phase: "no_route", hadRoute: false, distanceKm: null, durationMinutes: null }),
    "No road route",
  );
  assert.equal(
    routePillText({
      phase: "unavailable",
      hadRoute: false,
      distanceKm: null,
      durationMinutes: null,
    }),
    "Approximate path",
  );
  assert.equal(
    routePillText({ phase: "error", hadRoute: true, distanceKm: null, durationMinutes: null }),
    "Couldn’t calculate the route",
  );
});
