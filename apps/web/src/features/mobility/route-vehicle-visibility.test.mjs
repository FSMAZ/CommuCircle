import assert from "node:assert/strict";
import { test } from "node:test";

import { canSeeRouteVehicle, routeVehicleView } from "./route-vehicle-visibility.ts";

const route = {
  driverId: "driver-1",
  acceptedRiderIds: ["rider-1"],
};

test("the driver sees their own vehicle on their route", () => {
  assert.equal(routeVehicleView({ ...route, viewerId: "driver-1" }), "driver");
  assert.equal(canSeeRouteVehicle({ ...route, viewerId: "driver-1" }), true);
});

test("a rider who joined the ride sees that driver's vehicle", () => {
  assert.equal(routeVehicleView({ ...route, viewerId: "rider-1" }), "rider");
  assert.equal(canSeeRouteVehicle({ ...route, viewerId: "rider-1" }), true);
});

test("everyone else sees no vehicle", () => {
  for (const viewerId of ["rider-pending", "driver-2", "stranger", ""]) {
    assert.equal(routeVehicleView({ ...route, viewerId }), "hidden");
    assert.equal(canSeeRouteVehicle({ ...route, viewerId }), false);
  }
});

test("a route with no booked rider is still visible to its driver only", () => {
  const alone = { driverId: "driver-1", acceptedRiderIds: [] };
  assert.equal(canSeeRouteVehicle({ ...alone, viewerId: "driver-1" }), true);
  assert.equal(canSeeRouteVehicle({ ...alone, viewerId: "rider-1" }), false);
});
