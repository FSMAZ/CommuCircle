import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { BadRequestException } from "@nestjs/common";
import { CircuitBreaker, MinInterval, TtlCache } from "../src/geocoding/geocode-cache";
import { createGeocodingProvider } from "../src/geocoding/geocoding-provider.factory";
import { GeocodingProviderError, type GeocodingProvider } from "../src/geocoding/geocoding-types";
import { GeocodingService } from "../src/geocoding/geocoding.service";
import { NominatimProvider } from "../src/geocoding/providers/nominatim.provider";
import { NullProvider } from "../src/geocoding/providers/null.provider";
import { PhotonProvider } from "../src/geocoding/providers/photon.provider";

// ── Test doubles ──────────────────────────────────────────────────────────

type FakePlace = {
  id: string;
  name: string;
  area: string | null;
  category: string;
  lat: number;
  lng: number;
};

/** Minimal stand-in for PlacesService: only `.search()` is used by GeocodingService. */
function fakePlacesService(catalog: FakePlace[]) {
  return {
    async search(query: {
      q?: string;
      nearLat?: number;
      nearLng?: number;
      radiusM?: number;
      city?: string;
      limit?: number;
    }) {
      let items = catalog;
      if (query.nearLat !== undefined) {
        const { nearLat, nearLng, radiusM } = query;
        items = items.filter((p) => {
          const d = haversine(p, { lat: nearLat!, lng: nearLng! });
          return d <= (radiusM ?? Infinity);
        });
      }
      const limit = query.limit ?? 20;
      return {
        items: items.slice(0, limit).map((p) => ({
          ...p,
          distanceMeters:
            query.nearLat !== undefined
              ? Math.round(haversine(p, { lat: query.nearLat!, lng: query.nearLng! }))
              : null,
        })),
        limit,
        offset: 0,
        hasMore: items.length > limit,
        attribution: "test",
      };
    },
  } as unknown as import("../src/places/places.service").PlacesService;
}

function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

class FakeProvider implements GeocodingProvider {
  readonly name = "fake";
  calls: Array<{ query: string }> = [];
  suggestImpl: GeocodingProvider["suggest"] = async () => [];
  reverseImpl: GeocodingProvider["reverse"] = async () => null;

  constructor(readonly supportsAutocomplete = true) {}

  async suggest(query: string, bias: Parameters<GeocodingProvider["suggest"]>[1], limit: number) {
    this.calls.push({ query });
    return this.suggestImpl(query, bias, limit);
  }

  async reverse(lat: number, lng: number) {
    return this.reverseImpl(lat, lng);
  }

  async ping() {
    return true;
  }
}

const NED = { id: "ned", name: "NED University", area: "University Road", category: "university", lat: 24.9, lng: 67.1 };
const JPMC = { id: "jpmc", name: "Jinnah Hospital", area: "Saddar", category: "hospital", lat: 24.86, lng: 67.01 };

// ── GeocodingService ─────────────────────────────────────────────────────

describe("GeocodingService.search", () => {
  test("catalogue results come first (predefined location priority)", async () => {
    const provider = new FakeProvider();
    provider.suggestImpl = async () => [
      { id: "g1", name: "Some Mall", address: "Some Mall, Karachi", lat: 24.95, lng: 67.05 },
      { id: "g2", name: "Another Place", address: "Another Place, Karachi", lat: 24.7, lng: 67.3 },
    ];
    const service = new GeocodingService(fakePlacesService([NED]), provider);

    const result = await service.search({ q: "ned", limit: 3 });

    assert.equal(result.items.length, 3);
    assert.equal(result.items[0]!.source, "catalog");
    assert.equal(result.items[0]!.placeId, "ned");
    assert.ok(result.items.slice(1).every((i) => i.source === "geocoder"));
  });

  test("external provider fills in when the catalogue has too few results", async () => {
    const provider = new FakeProvider();
    provider.suggestImpl = async () => [
      { id: "g1", name: "Random Street", address: "Random Street, Karachi", lat: 24.95, lng: 67.05 },
    ];
    const service = new GeocodingService(fakePlacesService([]), provider);

    const result = await service.search({ q: "random", limit: 5 });

    assert.equal(result.items.length, 1);
    assert.equal(result.items[0]!.source, "geocoder");
    assert.equal(result.providerDegraded, false);
  });

  test("suppresses a geocoder duplicate of a catalogue place (same spot, overlapping name)", async () => {
    const provider = new FakeProvider();
    provider.suggestImpl = async () => [
      {
        id: "g1",
        name: "NED University of Engineering & Technology",
        address: "NED University, Karachi",
        lat: 24.9005, // ~60 m away
        lng: 67.1005,
      },
      { id: "g2", name: "Unrelated Place", address: "Unrelated Place", lat: 24.95, lng: 67.05 },
    ];
    const service = new GeocodingService(fakePlacesService([NED]), provider);

    const result = await service.search({ q: "ned", limit: 5 });

    assert.equal(result.items.length, 2);
    assert.ok(!result.items.some((i) => i.name.includes("Engineering")));
    assert.ok(result.items.some((i) => i.name === "Unrelated Place"));
  });

  test("does not call the provider when it does not support autocomplete", async () => {
    const provider = new FakeProvider(false);
    let called = false;
    provider.suggestImpl = async () => {
      called = true;
      return [];
    };
    const service = new GeocodingService(fakePlacesService([]), provider);

    await service.search({ q: "anything", limit: 5 });

    assert.equal(called, false);
  });

  test("degrades gracefully when the provider times out (catalogue results still returned)", async () => {
    const provider = new FakeProvider();
    provider.suggestImpl = async () => {
      throw new GeocodingProviderError("timed out", "timeout");
    };
    const service = new GeocodingService(fakePlacesService([NED]), provider);

    const result = await service.search({ q: "ned", limit: 5 });

    assert.equal(result.providerDegraded, true);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0]!.source, "catalog");
  });

  test("stops calling a provider after repeated failures (circuit open)", async () => {
    const provider = new FakeProvider();
    let calls = 0;
    provider.suggestImpl = async () => {
      calls += 1;
      throw new GeocodingProviderError("down", "timeout");
    };
    const service = new GeocodingService(fakePlacesService([]), provider);

    for (let i = 0; i < 4; i += 1) {
      const result = await service.search({ q: `query ${i}`, limit: 5 });
      assert.equal(result.providerDegraded, true);
      assert.deepEqual(result.items, []);
    }

    assert.equal(calls, 3);
  });

  test("degrades gracefully when the provider is unavailable (generic failure)", async () => {
    const provider = new FakeProvider();
    provider.suggestImpl = async () => {
      throw new Error("ECONNREFUSED");
    };
    const service = new GeocodingService(fakePlacesService([]), provider);

    const result = await service.search({ q: "anything", limit: 5 });

    assert.equal(result.providerDegraded, true);
    assert.deepEqual(result.items, []);
  });

  test("passes Urdu text through to the provider unchanged", async () => {
    const provider = new FakeProvider();
    const service = new GeocodingService(fakePlacesService([]), provider);

    await service.search({ q: "جناح", limit: 5 });

    assert.equal(provider.calls[0]!.query, "جناح");
  });

  test("drops geocoder hits outside the selected city bounds", async () => {
    const provider = new FakeProvider();
    provider.suggestImpl = async () => [
      { id: "khi", name: "Clifton Block 2", address: "Clifton, Karachi", lat: 24.81, lng: 67.03 },
      { id: "lhe", name: "Mall Road", address: "Mall Road, Lahore", lat: 31.56, lng: 74.32 },
    ];
    const service = new GeocodingService(fakePlacesService([]), provider);

    const result = await service.search({ q: "mall", city: "karachi", limit: 5 });

    assert.deepEqual(
      result.items.map((item) => item.name),
      ["Clifton Block 2"],
    );
  });

  test("suppresses a second geocoder hit for the same physical place", async () => {
    const provider = new FakeProvider();
    provider.suggestImpl = async () => [
      { id: "a", name: "Dolmen Mall Clifton", address: "Dolmen Mall", lat: 24.802, lng: 67.03 },
      { id: "b", name: "Dolmen Mall", address: "Dolmen Mall Clifton", lat: 24.8022, lng: 67.0302 },
      { id: "c", name: "Boat Basin", address: "Boat Basin", lat: 24.82, lng: 67.03 },
    ];
    const service = new GeocodingService(fakePlacesService([]), provider);

    const result = await service.search({ q: "dolmen", limit: 5 });

    assert.equal(result.items.filter((item) => item.name.includes("Dolmen")).length, 1);
    assert.ok(result.items.some((item) => item.name === "Boat Basin"));
  });

  test("prefers the Urdu catalogue name when the query is in Urdu", async () => {
    const provider = new FakeProvider();
    const service = new GeocodingService(
      fakePlacesService([{ ...NED, nameUr: "این ای ڈی یونیورسٹی" } as FakePlace & { nameUr: string }]),
      provider,
    );

    const result = await service.search({ q: "یونیورسٹی", limit: 5 });

    assert.equal(result.items[0]!.name, "این ای ڈی یونیورسٹی");
    assert.equal(result.items[0]!.placeId, "ned");
  });

  test("uses a catalogue pickup point when one is verified", async () => {
    const provider = new FakeProvider();
    const service = new GeocodingService(
      fakePlacesService([
        {
          ...NED,
          pickup: { lat: 24.901, lng: 67.101, note: "Main gate" },
        } as FakePlace & { pickup: { lat: number; lng: number; note: string } },
      ]),
      provider,
    );

    const result = await service.search({ q: "ned", limit: 5 });

    assert.equal(result.items[0]!.lat, 24.901);
    assert.equal(result.items[0]!.lng, 67.101);
    assert.match(result.items[0]!.address, /Main gate/);
  });

  test("empty query returns no results without touching the provider", async () => {
    const provider = new FakeProvider();
    let called = false;
    provider.suggestImpl = async () => {
      called = true;
      return [];
    };
    const service = new GeocodingService(fakePlacesService([NED]), provider);

    const result = await service.search({ q: "   ", limit: 5 });

    assert.deepEqual(result.items, []);
    assert.equal(called, false);
  });
});

describe("GeocodingService.reverse", () => {
  test("rejects invalid coordinates", async () => {
    const service = new GeocodingService(fakePlacesService([]), new NullProvider());
    await assert.rejects(() => service.reverse(91, 200), BadRequestException);
  });

  test("describes a manually dropped pin from a nearby catalogue place, keeping the pin's own coordinates", async () => {
    const service = new GeocodingService(fakePlacesService([NED]), new NullProvider());

    const result = await service.reverse(24.9005, 67.1005);

    assert.equal(result.source, "catalog");
    assert.match(result.address!, /NED University/);
    assert.equal(result.lat, 24.9005);
    assert.equal(result.lng, 67.1005);
  });

  test("falls back to the provider when no catalogue place is nearby", async () => {
    const provider = new FakeProvider();
    provider.reverseImpl = async (lat, lng) => ({
      address: "Some Street, Karachi",
      lat,
      lng,
    });
    const service = new GeocodingService(fakePlacesService([JPMC]), provider);

    const result = await service.reverse(24.7, 67.3);

    assert.equal(result.source, "geocoder");
    assert.equal(result.address, "Some Street, Karachi");
  });

  test("degrades to 'none' (never throws) when the provider reverse lookup fails", async () => {
    const provider = new FakeProvider();
    provider.reverseImpl = async () => {
      throw new Error("ETIMEDOUT");
    };
    const service = new GeocodingService(fakePlacesService([JPMC]), provider);

    const result = await service.reverse(24.7, 67.3);

    assert.equal(result.source, "none");
    assert.equal(result.address, null);
  });

  test("ignores a provider reverse hit that is far from the dropped pin", async () => {
    const provider = new FakeProvider();
    provider.reverseImpl = async () => ({
      address: "Mall Road, Lahore",
      lat: 31.56,
      lng: 74.32,
    });
    const service = new GeocodingService(fakePlacesService([JPMC]), provider);

    const result = await service.reverse(24.75, 67.2);

    assert.equal(result.source, "none");
    assert.equal(result.address, null);
    assert.equal(result.lat, 24.75);
    assert.equal(result.lng, 67.2);
  });

  test("returns 'none' when nothing nearby and no provider is configured", async () => {
    const service = new GeocodingService(fakePlacesService([JPMC]), new NullProvider());

    const result = await service.reverse(24.7, 67.3);

    assert.equal(result.source, "none");
    assert.equal(result.address, null);
  });
});

// ── Provider selection ───────────────────────────────────────────────────

describe("createGeocodingProvider", () => {
  test("defaults to the null provider (manual pin only)", () => {
    const provider = createGeocodingProvider({});
    assert.ok(provider instanceof NullProvider);
  });

  test("selects Photon when configured with a base URL", () => {
    const provider = createGeocodingProvider({
      GEOCODING_PROVIDER: "photon",
      GEOCODING_BASE_URL: "http://geo.internal:2322",
    });
    assert.ok(provider instanceof PhotonProvider);
    assert.equal(provider.supportsAutocomplete, true);
  });

  test("selects Nominatim but never allows autocomplete through it", () => {
    const provider = createGeocodingProvider({
      GEOCODING_PROVIDER: "nominatim",
      GEOCODING_BASE_URL: "https://nominatim.openstreetmap.org",
    });
    assert.ok(provider instanceof NominatimProvider);
    assert.equal(provider.supportsAutocomplete, false);
  });

  test("falls back to the null provider for an unknown kind", () => {
    const provider = createGeocodingProvider({
      GEOCODING_PROVIDER: "bogus",
      GEOCODING_BASE_URL: "http://geo.internal:2322",
    });
    assert.ok(provider instanceof NullProvider);
  });

  test("falls back to the null provider for a malformed base URL instead of crashing", () => {
    const provider = createGeocodingProvider({
      GEOCODING_PROVIDER: "photon",
      GEOCODING_BASE_URL: "not a url",
    });
    assert.ok(provider instanceof NullProvider);
  });
});

// ── Nominatim: refuses autocomplete even if asked directly ──────────────

describe("NominatimProvider", () => {
  test("suggest() throws instead of ever calling the public Nominatim server for autocomplete", async () => {
    const provider = new NominatimProvider("https://nominatim.openstreetmap.org", 5000, "test-agent");
    await assert.rejects(
      () => provider.suggest("anything", { lat: 24.9, lng: 67.1, south: 24.7, west: 66.6, north: 25.3, east: 67.6 }, 5),
      GeocodingProviderError,
    );
  });
});

// ── geocode-cache.ts ──────────────────────────────────────────────────────

describe("TtlCache", () => {
  test("caches a loaded value and expires it after the TTL", async () => {
    const cache = new TtlCache<number>(20);
    let loads = 0;
    const load = async () => {
      loads += 1;
      return 42;
    };

    assert.equal(await cache.getOrSet("k", load), 42);
    assert.equal(await cache.getOrSet("k", load), 42);
    assert.equal(loads, 1, "second call should hit the cache");

    await new Promise((r) => setTimeout(r, 30));
    assert.equal(await cache.getOrSet("k", load), 42);
    assert.equal(loads, 2, "entry should have expired");
  });

  test("evicts the oldest entry once maxEntries is exceeded", () => {
    const cache = new TtlCache<number>(10_000, 2);
    cache.set("a", 1);
    cache.set("b", 2);
    cache.set("c", 3);
    assert.equal(cache.size, 2);
    assert.equal(cache.get("a"), undefined);
    assert.equal(cache.get("c"), 3);
  });
});

describe("CircuitBreaker", () => {
  test("opens after the threshold and closes again after the cooldown", async () => {
    const breaker = new CircuitBreaker(2, 40);
    let calls = 0;
    const fail = () =>
      breaker.run(async () => {
        calls += 1;
        throw new Error("down");
      });

    await assert.rejects(fail);
    await assert.rejects(fail);
    await assert.rejects(
      () => breaker.run(async () => 1),
      (err: unknown) => err instanceof GeocodingProviderError && err.cause === "circuit",
    );
    assert.equal(calls, 2);

    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(await breaker.run(async () => 7), 7);
  });
});

describe("MinInterval", () => {
  test("serialises calls at least minIntervalMs apart", async () => {
    const throttle = new MinInterval(30);
    const timestamps: number[] = [];
    await Promise.all(
      [1, 2, 3].map(() => throttle.run(async () => timestamps.push(Date.now()))),
    );
    assert.equal(timestamps.length, 3);
    assert.ok(timestamps[1]! - timestamps[0]! >= 25, "gap 1→2 should respect the throttle");
    assert.ok(timestamps[2]! - timestamps[1]! >= 25, "gap 2→3 should respect the throttle");
  });
});

// ── fetchJson timeout (used by every real provider) ──────────────────────

describe("fetchJson", () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  test("raises a timeout GeocodingProviderError when the upstream never responds", async () => {
    globalThis.fetch = ((_url: string, opts: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) => {
        opts.signal.addEventListener("abort", () => {
          const err = new Error("aborted");
          err.name = "AbortError";
          reject(err);
        });
      })) as typeof fetch;

    const { fetchJson } = await import("../src/geocoding/providers/http");
    await assert.rejects(
      () => fetchJson("http://example.invalid/api", { timeoutMs: 20 }),
      (err: unknown) => err instanceof GeocodingProviderError && err.cause === "timeout",
    );
  });

  test("raises an http GeocodingProviderError on a non-2xx response", async () => {
    globalThis.fetch = (async () => ({ ok: false, status: 503 }) as Response) as typeof fetch;

    const { fetchJson } = await import("../src/geocoding/providers/http");
    await assert.rejects(
      () => fetchJson("http://example.invalid/api", { timeoutMs: 1000 }),
      (err: unknown) => err instanceof GeocodingProviderError && err.cause === "http",
    );
  });
});

// ── Photon response parsing ───────────────────────────────────────────────

describe("PhotonProvider", () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  test("parses GeoJSON features into suggestions", async () => {
    globalThis.fetch = (async () =>
      ({
        ok: true,
        json: async () => ({
          features: [
            {
              properties: { osm_id: 1, osm_type: "N", name: "Dolmen Mall", city: "Karachi" },
              geometry: { coordinates: [67.03, 24.8] },
            },
          ],
        }),
      }) as Response) as typeof fetch;

    const provider = new PhotonProvider("http://geo.internal:2322", 5000, "test-agent");
    const results = await provider.suggest(
      "dolmen",
      { lat: 24.9, lng: 67.1, south: 24.7, west: 66.6, north: 25.3, east: 67.6 },
      5,
    );

    assert.equal(results.length, 1);
    assert.equal(results[0]!.name, "Dolmen Mall");
    assert.equal(results[0]!.lat, 24.8);
    assert.equal(results[0]!.lng, 67.03);
  });

  test("asks Photon for English labels on Latin queries and omits lang for Urdu", async () => {
    const urls: string[] = [];
    globalThis.fetch = (async (url: string) => {
      urls.push(String(url));
      return { ok: true, json: async () => ({ features: [] }) } as Response;
    }) as typeof fetch;

    const provider = new PhotonProvider("http://geo.internal:2322", 5000, "test-agent");
    const bias = { lat: 24.9, lng: 67.1, south: 24.7, west: 66.6, north: 25.3, east: 67.6 };
    await provider.suggest("jinnah", bias, 5);
    await provider.suggest("جناح", bias, 5);

    assert.equal(new URL(urls[0]!).searchParams.get("lang"), "en");
    assert.equal(new URL(urls[1]!).searchParams.get("bbox"), "66.6,24.7,67.6,25.3");
    assert.equal(new URL(urls[1]!).searchParams.has("lang"), false);
  });

  test("drops Photon features outside the requested bounds", async () => {
    globalThis.fetch = (async () =>
      ({
        ok: true,
        json: async () => ({
          features: [
            {
              properties: { osm_id: 1, osm_type: "N", name: "In Karachi", city: "Karachi" },
              geometry: { coordinates: [67.03, 24.8] },
            },
            {
              properties: { osm_id: 2, osm_type: "N", name: "In Lahore", city: "Lahore" },
              geometry: { coordinates: [74.32, 31.56] },
            },
          ],
        }),
      }) as Response) as typeof fetch;

    const provider = new PhotonProvider("http://geo.internal:2322", 5000, "test-agent");
    const results = await provider.suggest(
      "mall",
      { lat: 24.9, lng: 67.1, south: 24.7, west: 66.6, north: 25.3, east: 67.6 },
      5,
    );

    assert.deepEqual(results.map((item) => item.name), ["In Karachi"]);
  });

  test("throttles the public Photon demo host", async () => {
    const times: number[] = [];
    globalThis.fetch = (async () => {
      times.push(Date.now());
      return { ok: true, json: async () => ({ features: [] }) } as Response;
    }) as typeof fetch;

    const provider = new PhotonProvider("https://photon.komoot.io", 5000, "test-agent");
    const bias = { lat: 24.9, lng: 67.1, south: 24.7, west: 66.6, north: 25.3, east: 67.6 };
    await provider.suggest("a", bias, 1);
    await provider.suggest("b", bias, 1);

    assert.ok(times[1]! - times[0]! >= 200);
  });

  test("reverse() returns null when Photon has no feature for the point", async () => {
    globalThis.fetch = (async () => ({ ok: true, json: async () => ({ features: [] }) }) as Response) as typeof fetch;

    const provider = new PhotonProvider("http://geo.internal:2322", 5000, "test-agent");
    const result = await provider.reverse(24.9, 67.1);

    assert.equal(result, null);
  });
});
