import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { BadRequestException } from "@nestjs/common";
import { prepareRoutePoints } from "../src/routing/points";
import { decodePolyline, encodePolyline } from "../src/routing/polyline";
import { createRoutingProvider } from "../src/routing/routing-provider.factory";
import { geometryColumns, RoutingService } from "../src/routing/routing.service";
import { NoRoadRoute, RoutingProviderError, type RoutingProvider } from "../src/routing/routing-types";
import { NullRoutingProvider } from "../src/routing/providers/null.provider";
import { OsrmProvider } from "../src/routing/providers/osrm.provider";

const MALIR = { lat: 24.9435, lng: 67.2098 };
const CHUNDRIGAR = { lat: 24.8489, lng: 67.0011 };
const GULSHAN = { lat: 24.926, lng: 67.092 };
const CLIFTON = { lat: 24.8138, lng: 67.0299 };

function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

class FakeEngine implements RoutingProvider {
  readonly name = "fake";
  readonly available = true;
  readonly dataVersion = "pk-test";
  calls = 0;
  impl: RoutingProvider["route"] = async (points) => {
    const road = [
      points[0]!,
      { lat: (points[0]!.lat + points[points.length - 1]!.lat) / 2 + 0.02, lng: points[0]!.lng },
      points[points.length - 1]!,
    ];
    return [
      {
        encodedPolyline: encodePolyline(road),
        distanceMeters: 28_000,
        durationSeconds: 2_100,
        legs: points.slice(1).map(() => ({ distanceMeters: 14_000, durationSeconds: 1_050 })),
        snapped: points.map((p) => ({ ...p, distanceFromInputMeters: 12 })),
      },
    ];
  };

  async route(points: Parameters<RoutingProvider["route"]>[0], alternatives: boolean) {
    this.calls += 1;
    return this.impl(points, alternatives);
  }

  async ping() {
    return true;
  }
}

describe("prepareRoutePoints", () => {
  test("rejects invalid coordinates", () => {
    assert.throws(
      () => prepareRoutePoints([{ lat: 91, lng: 67 }, CHUNDRIGAR]),
      (err: unknown) => err instanceof BadRequestException && (err.getResponse() as { code: string }).code === "INVALID_COORDINATES",
    );
  });

  test("rejects null island", () => {
    assert.throws(
      () => prepareRoutePoints([{ lat: 0, lng: 0 }, CHUNDRIGAR]),
      (err: unknown) => err instanceof BadRequestException && (err.getResponse() as { code: string }).code === "INVALID_COORDINATES",
    );
  });

  test("rejects a point outside Pakistan", () => {
    assert.throws(
      () => prepareRoutePoints([{ lat: 51.5, lng: -0.12 }, CHUNDRIGAR]),
      (err: unknown) => err instanceof BadRequestException && (err.getResponse() as { code: string }).code === "OUTSIDE_SERVICE_AREA",
    );
  });

  test("rejects more than 12 points", () => {
    const points = Array.from({ length: 13 }, (_, i) => ({ lat: 24.8 + i * 0.01, lng: 67.0 }));
    assert.throws(
      () => prepareRoutePoints(points),
      (err: unknown) => err instanceof BadRequestException && (err.getResponse() as { code: string }).code === "TOO_MANY_WAYPOINTS",
    );
  });

  test("collapses consecutive duplicates", () => {
    const points = prepareRoutePoints([MALIR, { lat: MALIR.lat, lng: MALIR.lng + 0.00001 }, CHUNDRIGAR]);
    assert.equal(points.length, 2);
  });
});

describe("polyline compatibility", () => {
  test("decodes a stored Google/OSRM precision-5 polyline", () => {
    const encoded = "_p~iF~ps|U_ulLnnqC_mqNvxq`@";
    assert.deepEqual(decodePolyline(encoded), [
      { lat: 38.5, lng: -120.2 },
      { lat: 40.7, lng: -120.95 },
      { lat: 43.252, lng: -126.453 },
    ]);
  });

  test("a straight stored path still round-trips", () => {
    const encoded = encodePolyline([MALIR, CHUNDRIGAR]);
    assert.deepEqual(decodePolyline(encoded), [MALIR, CHUNDRIGAR]);
  });
});

describe("RoutingService", () => {
  test("Karachi pair returns road geometry, distance and a free-flow duration", async () => {
    const engine = new FakeEngine();
    const service = new RoutingService(engine);
    const result = await service.calculate([MALIR, CHUNDRIGAR]);

    assert.equal(result.status, "ok");
    assert.equal(result.source, "osrm");
    assert.equal(result.trafficAware, false);
    assert.equal(result.approximate, false);
    assert.equal(result.distanceMeters, 28_000);
    assert.equal(result.distanceKm, 28);
    assert.equal(result.durationSeconds, 2_100);
    assert.equal(result.durationMinutes, 35);
    assert.ok(result.distanceMeters > haversineMeters(MALIR, CHUNDRIGAR));
    assert.equal(result.legs.length, 1);
    assert.equal(decodePolyline(result.encodedPolyline!).length, 3);
    assert.equal(result.snapped[0]!.distanceFromInputMeters, 12);
    assert.equal(result.dataVersion, "pk-test");
  });

  test("multi-waypoint route has one leg per gap", async () => {
    const engine = new FakeEngine();
    const service = new RoutingService(engine);
    const result = await service.calculate([MALIR, GULSHAN, CLIFTON]);
    assert.equal(result.legs.length, 2);
    assert.equal(result.status, "ok");
  });

  test("caches a successful calculation", async () => {
    const engine = new FakeEngine();
    const service = new RoutingService(engine);
    const first = await service.calculate([MALIR, CLIFTON]);
    const second = await service.calculate([MALIR, CLIFTON]);
    assert.equal(engine.calls, 1);
    assert.equal(first.cached, false);
    assert.equal(second.cached, true);
    assert.equal(second.distanceMeters, 28_000);
  });

  test("no road connection does not invent a duration", async () => {
    const engine = new FakeEngine();
    engine.impl = async () => {
      throw new NoRoadRoute();
    };
    const service = new RoutingService(engine);
    const result = await service.calculate([MALIR, CLIFTON]);
    assert.equal(result.status, "no_route");
    assert.equal(result.encodedPolyline, null);
    assert.equal(result.durationSeconds, null);
    assert.equal(result.distanceMeters, null);
  });

  test("a timeout falls back to a straight guide without an ETA", async () => {
    const engine = new FakeEngine();
    engine.impl = async () => {
      throw new RoutingProviderError("Timed out", "timeout");
    };
    const service = new RoutingService(engine);
    const result = await service.calculate([MALIR, CHUNDRIGAR]);
    assert.equal(result.status, "unavailable");
    assert.equal(result.approximate, true);
    assert.equal(result.source, "straight_line");
    assert.equal(result.durationSeconds, null);
    assert.equal(result.distanceMeters, null);
    assert.deepEqual(decodePolyline(result.encodedPolyline!), [MALIR, CHUNDRIGAR]);
  });

  test("an unreachable engine falls back the same way", async () => {
    const engine = new FakeEngine();
    engine.impl = async () => {
      throw new RoutingProviderError("Network error", "network");
    };
    const service = new RoutingService(engine);
    const result = await service.calculate([GULSHAN, CLIFTON]);
    assert.equal(result.status, "unavailable");
    assert.equal(result.approximate, true);
    assert.equal(decodePolyline(result.encodedPolyline!).length, 2);
  });

  test("stops calling the engine after repeated failures", async () => {
    const engine = new FakeEngine();
    engine.impl = async () => {
      throw new RoutingProviderError("Timed out", "timeout");
    };
    const service = new RoutingService(engine);
    for (let i = 0; i < 4; i += 1) {
      const result = await service.calculate([
        { lat: 24.86, lng: 67.01 },
        { lat: 24.9 + i * 0.01, lng: 67.08 },
      ]);
      assert.equal(result.status, "unavailable");
    }
    assert.equal(engine.calls, 3);
  });

  test("a disabled engine never makes a network call", async () => {
    const service = new RoutingService(new NullRoutingProvider());
    const result = await service.calculate([MALIR, CLIFTON]);
    assert.equal(result.source, "straight_line");
    assert.equal(result.approximate, true);
    assert.equal(await service.health(), "disabled");
  });

  test("stored columns ignore any caller-supplied distance", () => {
    const stored = geometryColumns({
      status: "ok",
      approximate: false,
      encodedPolyline: "road",
      distanceMeters: 28_000,
      distanceKm: 28,
      durationSeconds: 2_100,
      durationMinutes: 35,
      legs: [],
      snapped: [],
      alternatives: [],
      source: "osrm",
      dataVersion: "pk-test",
      trafficAware: false,
      cached: false,
    });
    assert.equal(stored.distanceMeters, 28_000);
    assert.equal(stored.durationSeconds, 2_100);
    assert.equal(stored.geometrySource, "osrm");
    assert.equal(stored.geometryDataVersion, "pk-test");
    assert.notEqual(stored.distanceMeters, 1);

    const down = geometryColumns({
      status: "unavailable",
      approximate: true,
      encodedPolyline: "straight",
      distanceMeters: null,
      distanceKm: null,
      durationSeconds: null,
      durationMinutes: null,
      legs: [],
      snapped: [],
      alternatives: [],
      source: "straight_line",
      dataVersion: null,
      trafficAware: false,
      cached: false,
    });
    assert.equal(down.distanceMeters, null);
    assert.equal(down.geometrySource, "straight_line");

    const none = geometryColumns({
      ...down,
      status: "no_route",
      approximate: false,
      encodedPolyline: null,
      source: "osrm",
    });
    assert.equal(none.geometrySource, "no_route");
    assert.equal(none.encodedPolyline, null);
  });
});

describe("createRoutingProvider", () => {
  test("defaults to no engine", () => {
    assert.ok(createRoutingProvider({}) instanceof NullRoutingProvider);
  });

  test("refuses the public OSRM demo", () => {
    const provider = createRoutingProvider({
      ROUTING_PROVIDER: "osrm",
      ROUTING_BASE_URL: "https://router.project-osrm.org",
    });
    assert.ok(provider instanceof NullRoutingProvider);
  });

  test("selects OSRM for a private base URL", () => {
    const provider = createRoutingProvider({
      ROUTING_PROVIDER: "osrm",
      ROUTING_BASE_URL: "http://geo.internal:5000",
      ROUTING_DATA_VERSION: "pk-2026-11-11",
    });
    assert.ok(provider instanceof OsrmProvider);
    assert.equal(provider.dataVersion, "pk-2026-11-11");
  });

  test("an unknown engine disables routing", () => {
    const provider = createRoutingProvider({
      ROUTING_PROVIDER: "graphhopper",
      ROUTING_BASE_URL: "http://geo.internal:5000",
    });
    assert.ok(provider instanceof NullRoutingProvider);
  });
});

describe("OsrmProvider", () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  test("requests driving geometry in longitude,latitude order and parses it", async () => {
    const road = encodePolyline([MALIR, GULSHAN, CHUNDRIGAR]);
    let captured = "";
    globalThis.fetch = (async (url: string) => {
      captured = String(url);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          code: "Ok",
          routes: [
            {
              geometry: road,
              distance: 28_450.4,
              duration: 2_140.2,
              legs: [
                { distance: 12_000, duration: 900 },
                { distance: 16_450.4, duration: 1_240.2 },
              ],
            },
            {
              geometry: encodePolyline([MALIR, CHUNDRIGAR]),
              distance: 31_000,
              duration: 2_400,
              legs: [{ distance: 31_000, duration: 2_400 }],
            },
          ],
          waypoints: [
            { location: [MALIR.lng, MALIR.lat], distance: 8 },
            { location: [GULSHAN.lng, GULSHAN.lat], distance: 4 },
            { location: [CHUNDRIGAR.lng, CHUNDRIGAR.lat], distance: 6 },
          ],
        }),
      } as Response;
    }) as typeof fetch;

    const provider = new OsrmProvider("http://geo.internal:5000", 2000, "test-agent", "pk-test");
    const routes = await provider.route([MALIR, GULSHAN, CHUNDRIGAR], true);

    assert.match(captured, /67\.2098,24\.9435;67\.092,24\.926;67\.0011,24\.8489/);
    assert.match(captured, /overview=full/);
    assert.match(captured, /geometries=polyline/);
    assert.match(captured, /alternatives=true/);
    assert.equal(routes.length, 2);
    assert.equal(routes[0]!.distanceMeters, 28_450);
    assert.equal(routes[0]!.durationSeconds, 2_140);
    assert.equal(routes[0]!.legs.length, 2);
    assert.equal(decodePolyline(routes[0]!.encodedPolyline).length, 3);
    assert.equal(routes[0]!.snapped[1]!.distanceFromInputMeters, 4);
  });

  test("treats an OSRM NoRoute body as no road, including HTTP 400", async () => {
    globalThis.fetch = (async () =>
      ({
        ok: false,
        status: 400,
        json: async () => ({ code: "NoRoute", message: "No route found" }),
      }) as Response) as typeof fetch;

    const provider = new OsrmProvider("http://geo.internal:5000", 2000, "test-agent", null);
    await assert.rejects(() => provider.route([MALIR, CLIFTON], false), NoRoadRoute);
  });

  test("times out when the engine never answers", async () => {
    globalThis.fetch = ((_url: string, opts: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) => {
        opts.signal.addEventListener("abort", () => {
          const err = new Error("aborted");
          err.name = "AbortError";
          reject(err);
        });
      })) as typeof fetch;

    const provider = new OsrmProvider("http://geo.internal:5000", 30, "test-agent", null);
    await assert.rejects(
      () => provider.route([MALIR, CLIFTON], false),
      (err: unknown) => err instanceof RoutingProviderError && err.cause === "timeout",
    );
  });

  test("reports the engine unavailable on a network error", async () => {
    globalThis.fetch = (async () => {
      throw new Error("ECONNREFUSED");
    }) as typeof fetch;

    const provider = new OsrmProvider("http://geo.internal:5000", 1000, "test-agent", null);
    await assert.rejects(
      () => provider.route([MALIR, CLIFTON], false),
      (err: unknown) => err instanceof RoutingProviderError && err.cause === "network",
    );
  });
});
