import assert from "node:assert/strict";
import { test } from "node:test";
import { BadRequestException } from "@nestjs/common";
import { prepareRouteStops } from "../src/daily-routes/route-stop-rules";

const home = { lat: 24.9435, lng: 67.2098 };
const destination = { lat: 24.8489, lng: 67.0011 };

test("keeps pickups ahead of drop-offs in sequence order", () => {
  const stops = prepareRouteStops(home, destination, [
    { kind: "dropoff" as const, sequence: 1, lat: 24.88, lng: 67.05 },
    { kind: "pickup" as const, sequence: 0, lat: 24.92, lng: 67.12 },
  ]);
  assert.deepEqual(
    stops.map((stop) => stop.kind),
    ["pickup", "dropoff"],
  );
});

test("rejects a repeated pin and a pickup after a drop-off", () => {
  assert.throws(
    () =>
      prepareRouteStops(home, destination, [
        { kind: "pickup" as const, sequence: 0, lat: home.lat, lng: home.lng },
      ]),
    (err: unknown) =>
      err instanceof BadRequestException &&
      (err.getResponse() as { code: string }).code === "DUPLICATE_STOP",
  );

  assert.throws(
    () =>
      prepareRouteStops(home, destination, [
        { kind: "dropoff" as const, sequence: 0, lat: 24.9, lng: 67.1 },
        { kind: "pickup" as const, sequence: 1, lat: 24.91, lng: 67.11 },
      ]),
    (err: unknown) =>
      err instanceof BadRequestException &&
      (err.getResponse() as { code: string }).code === "INVALID_STOP_ORDER",
  );
});

test("allows a nearby gate that is not the same pin", () => {
  const stops = prepareRouteStops(home, destination, [
    { kind: "pickup" as const, sequence: 0, lat: home.lat + 0.001, lng: home.lng },
  ]);
  assert.equal(stops.length, 1);
});
