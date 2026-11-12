import assert from "node:assert/strict";
import { test } from "node:test";

import { projectOnSegment, projectOntoPath } from "./corridor-geometry.ts";

test("a bend in the road is closer than the straight line between the ends", () => {
  const home = { lat: 24.8, lng: 67.0 };
  const bend = { lat: 24.9, lng: 67.1 };
  const destination = { lat: 24.8, lng: 67.2 };
  const alongRoad = projectOntoPath(bend, [home, bend, destination]);
  const alongStraight = projectOnSegment(bend, home, destination);
  assert.ok(alongRoad.offsetKm < 0.05);
  assert.ok(alongRoad.t > 0.3 && alongRoad.t < 0.7);
  assert.ok(alongStraight.offsetKm > alongRoad.offsetKm);
});
