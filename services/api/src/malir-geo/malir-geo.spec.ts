import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { RoadGraph } from "./malir-geo-graph";
import {
  filterSuggestions,
  insideDatasetBbox,
  isGeneratedName,
  isOfferableGate,
  roadDisplayName,
  type RawSuggestion,
} from "./malir-geo-rules";
import { areaHitsToPlaceResults, mergeAreaAndProviderHits } from "./malir-geo-search";
import { MalirGeoService } from "./malir-geo.service";

const row = (over: Partial<RawSuggestion>): RawSuggestion => ({
  id: "X",
  name: "Name",
  kind: "place:restaurant",
  confidence_level: "MEDIUM",
  lat: 24.94,
  lon: 67.18,
  score: 1,
  context: null,
  ...over,
});

describe("malir-geo rules", () => {
  it("never shows generated names", () => {
    assert.equal(isGeneratedName("[GENERATED] MC-SA01-BLK00-RS-0001"), true);
    assert.equal(isGeneratedName("Roundabout at unnamed roads"), true);
    assert.equal(isGeneratedName("Askari 5"), false);
    const out = filterSuggestions(
      [row({ id: "A", name: "[GENERATED] MC-X", kind: "road" }), row({ id: "B", name: "Fouji Road", kind: "road" })],
      { limit: 10 },
    );
    assert.deepEqual(out.map((s) => s.id), ["B"]);
  });

  it("hides LOW and UNVERIFIED by default but allows them on request", () => {
    const rows = [
      row({ id: "H", confidence_level: "HIGH", lat: 24.1 }),
      row({ id: "L", confidence_level: "LOW", lat: 24.2 }),
      row({ id: "U", confidence_level: "UNVERIFIED", lat: 24.3 }),
    ];
    assert.deepEqual(filterSuggestions(rows, { limit: 10 }).map((s) => s.id), ["H"]);
    assert.deepEqual(filterSuggestions(rows, { limit: 10, includeLowConfidence: true }).map((s) => s.id), ["H", "L", "U"]);
  });

  it("marks gali locators approximate and gates unconfirmed", () => {
    const out = filterSuggestions(
      [
        row({ id: "G1", name: "Gali 1 off Road 5 · Askari 5", kind: "gali", lat: 24.1 }),
        row({ id: "CP6", name: "Malir Cantt Check Post 6", kind: "gate", lat: 24.2 }),
      ],
      { limit: 10, query: "gali 1" },
    );
    const gali = out.find((s) => s.kind === "gali");
    const gate = out.find((s) => s.kind === "gate");
    assert.equal(gali?.approximate, true);
    assert.match(gali?.hint ?? "", /approximate/i);
    assert.equal(gate?.unconfirmed, true);
    assert.match(gate?.hint ?? "", /unconfirmed/i);
  });

  it("hides gali locators from default suggestions so places can surface", () => {
    const out = filterSuggestions(
      [
        row({ id: "G1", name: "Gali 1 off Road 5 · Askari 5", kind: "gali", lat: 24.1 }),
        row({ id: "M1", name: "Askari V Masjid", kind: "place:mosque", lat: 24.11 }),
        row({ id: "S1", name: "Army Store", kind: "place:shop", lat: 24.12 }),
      ],
      { limit: 10, query: "askari" },
    );
    assert.deepEqual(out.map((s) => s.id).sort(), ["M1", "S1"]);
    assert.ok(out.every((s) => s.kind === "place"));
  });

  it("includes Road N galis when the query is for that road", () => {
    const out = filterSuggestions(
      [
        row({ id: "G1", name: "Gali 1 off Road 5 · Malir Cantt", kind: "gali", lat: 24.1 }),
        row({ id: "R5", name: "Road 5", kind: "road", lat: 24.11 }),
        row({ id: "LARK", name: "Cadet College Larkana", kind: "place:college_university", lat: 24.12 }),
      ],
      { limit: 10, query: "road 5" },
    );
    assert.ok(out.some((s) => s.id === "R5"));
    assert.ok(out.some((s) => s.id === "G1" && s.approximate));
    assert.ok(!out.some((s) => s.id === "LARK"));
  });

  it("drops rows without coordinates and duplicate names at one spot", () => {
    const out = filterSuggestions(
      [
        row({ id: "ASK-P05", name: "Askari 5", kind: "phase" }),
        row({ id: "MC-SA-01", name: "Askari 5", kind: "phase" }),
        row({ id: "ASK-P06", name: "Askari 6", kind: "phase", lat: null, lon: null }),
      ],
      { limit: 10 },
    );
    assert.deepEqual(out.map((s) => s.id), ["ASK-P05"]);
  });

  it("uses the gali locator only when the road has no real name", () => {
    assert.deepEqual(roadDisplayName({ name: "Fouji Road", name_is_generated: false, locator_label: "Fouji Road · Askari 5" }), {
      name: "Fouji Road",
      approximate: false,
    });
    assert.deepEqual(
      roadDisplayName({ name: "[GENERATED] RS-1", name_is_generated: true, locator_label: "Gali 3 off Road 5 · Askari 5" }),
      { name: "Gali 3 off Road 5 · Askari 5", approximate: true },
    );
    assert.deepEqual(roadDisplayName({ name: "[GENERATED] RS-1", name_is_generated: true, locator_label: null }), {
      name: null,
      approximate: false,
    });
  });

  it("offers only checkposts that have coordinates as gates", () => {
    assert.equal(isOfferableGate({ entity_type: "checkpost", lat: 24.9, lon: 67.1, name: "CP5" }), true);
    assert.equal(isOfferableGate({ entity_type: "checkpost", lat: null, lon: null, name: "CP1" }), false);
    assert.equal(isOfferableGate({ entity_type: "access_point_candidate", lat: 24.9, lon: 67.1, name: "x" }), false);
  });

  it("knows the dataset bounding box", () => {
    assert.equal(insideDatasetBbox(24.947, 67.182), true);
    assert.equal(insideDatasetBbox(24.86, 67.0), false);
  });
});

describe("malir-geo live search adapter", () => {
  const [place, gate] = filterSuggestions(
    [
      row({ id: "G1", name: "Gali 1 off Road 5 · Malir Cantt", kind: "gali", lat: 24.94 }),
      row({ id: "CP6", name: "Malir Cantt Check Post 6", kind: "gate", lat: 24.934, lon: 67.177 }),
      row({ id: "R1", name: "Lal Qila Restaurant", kind: "place:restaurant", lat: 24.95, context: "Askari 5" }),
    ],
    { limit: 10, query: "lal" },
  );
  const [gali] = filterSuggestions(
    [row({ id: "G1", name: "Gali 1 off Road 5 · Malir Cantt", kind: "gali", lat: 24.94 })],
    { limit: 10, query: "gali 1" },
  );
  const results = areaHitsToPlaceResults([place!, gate!, gali!]);

  it("writes trust markers into the saved label", () => {
    assert.equal(results[0]?.label, "Lal Qila Restaurant");
    assert.equal(results[0]?.area, "Restaurant · Askari 5");
    assert.equal(results[1]?.label, "Malir Cantt Check Post 6 (unconfirmed)");
    assert.equal(results[2]?.label, "Gali 1 off Road 5 (approx.)");
    assert.equal(results[2]?.area, "Gali · Malir Cantt");
    assert.ok(results.every((r) => r.id.startsWith("area:") && r.city === "Karachi"));
  });

  it("puts area rows first and drops provider duplicates", () => {
    const merged = mergeAreaAndProviderHits(
      results,
      [
        { label: "Lal Qila Restaurant, Karachi", lat: 24.9501, lng: 67.18 },
        { label: "Saddar", lat: 24.86, lng: 67.03 },
      ],
      10,
    );
    assert.deepEqual(merged.map((m) => m.label), [
      "Lal Qila Restaurant",
      "Malir Cantt Check Post 6 (unconfirmed)",
      "Gali 1 off Road 5 (approx.)",
      "Saddar",
    ]);
  });
});

describe("malir-geo road graph", () => {
  const g = new RoadGraph([
    { id: "a", source: 1, target: 2, lengthM: 100, name: "A", roadClass: "residential" },
    { id: "b", source: 2, target: 3, lengthM: 100, name: "B", roadClass: "residential" },
    { id: "c", source: 1, target: 3, lengthM: 250, name: "C", roadClass: "residential" },
    { id: "d", source: 4, target: 5, lengthM: 10, name: "D", roadClass: "residential" },
  ]);

  it("finds the shortest path in either direction", () => {
    assert.deepEqual(g.shortestPath(1, 3)?.edges.map((e) => e.id), ["a", "b"]);
    assert.equal(g.shortestPath(3, 1)?.lengthM, 200);
  });

  it("returns null for disconnected or unknown nodes", () => {
    assert.equal(g.shortestPath(1, 5), null);
    assert.equal(g.shortestPath(1, 99), null);
  });
});

// ── Integration against the local DB (skipped when GEO_DATABASE_URL is unset) ──

const DB = process.env.GEO_DATABASE_URL;

describe("malir-geo service against PostGIS", { skip: !DB && "GEO_DATABASE_URL not set" }, () => {
  let geo: MalirGeoService;
  before(() => {
    geo = new MalirGeoService();
  });
  after(async () => {
    await geo.onModuleDestroy();
  });

  it("autocomplete finds Askari phases with attribution", async () => {
    const res = await geo.autocomplete("askari", 10, false);
    assert.match(res.attribution, /OpenStreetMap contributors/);
    assert.ok(res.results.some((r) => r.name === "Askari 5" && r.kind === "phase"));
    assert.ok(res.results.every((r) => !r.name.startsWith("[GENERATED]")));
    assert.ok(res.results.every((r) => r.confidence === "HIGH" || r.confidence === "MEDIUM"));
  });

  it("autocomplete resolves a gali query as approximate", async () => {
    const res = await geo.autocomplete("gali 1 off road 5", 5, false);
    const gali = res.results.find((r) => r.kind === "gali");
    assert.ok(gali, "expected a gali result");
    assert.equal(gali.approximate, true);
    assert.match(gali.name.toLowerCase(), /gali 1 off road 5/);
  });

  it("autocomplete finds a check post and a chowk", async () => {
    const cp = await geo.autocomplete("check post 6", 5, false);
    assert.ok(cp.results.some((r) => r.id === "MC-GATE-CP6" && r.unconfirmed));
    const chowk = await geo.autocomplete("masjid moor", 5, false);
    assert.ok(chowk.results.some((r) => r.name === "Masjid Moor"));
  });

  it("autocomplete is under 50 ms (uncached, warm connection)", async () => {
    await geo.autocomplete("warmup", 5, false);
    const queries = ["fouji", "defence sq", "falcon", "restaurant", "bostan", "multan lines", "gali 3 off", "x20"];
    const times: number[] = [];
    for (const q of queries) {
      const t = performance.now();
      await geo.suggest(q, 10, false);
      times.push(performance.now() - t);
    }
    times.sort((a, b) => a - b);
    const p50 = times[Math.floor(times.length / 2)]!;
    console.log(`autocomplete ms: ${times.map((t) => t.toFixed(1)).join(", ")}`);
    assert.ok(p50 < 50, `median ${p50.toFixed(1)} ms`);
  });

  it("gates returns only CP5 and CP6, unconfirmed", async () => {
    const res = await geo.gates("AREA-MC");
    assert.deepEqual(res.results.map((g) => g.id).sort(), ["MC-GATE-CP5", "MC-GATE-CP6"]);
    assert.ok(res.results.every((g) => g.unconfirmed && g.lat != null));
  });

  it("chowks hides 'unnamed' generated labels", async () => {
    const res = await geo.chowks("AREA-MC");
    assert.ok(res.results.length > 0);
    assert.ok(res.results.every((c) => !/unnamed/i.test(c.name)));
  });

  it("snaps to a road without leaking generated names", async () => {
    const res = await geo.snap(24.96, 67.194, 300);
    assert.ok(res.response);
    assert.ok(res.response.distance_m < 300);
    assert.ok(!(res.response.road_name ?? "").startsWith("[GENERATED]"));
  });

  it("reverse labels a pickup inside Askari 5", async () => {
    const res = await geo.reverse(24.947288, 67.182208);
    assert.equal(res.inside_dataset, true);
    assert.ok(res.hierarchy.length >= 1);
    assert.ok(res.label);
    if (res.approximate) assert.match(res.label ?? "", /\(approx\.\)/);
    const outside = await geo.reverse(24.86, 67.0);
    assert.equal(outside.inside_dataset, false);
  });

  it("nearby returns trusted places only", async () => {
    const res = await geo.nearby(24.947288, 67.182208, 800, 10);
    assert.ok(res.results.every((r) => r.confidence === "HIGH" || r.confidence === "MEDIUM"));
  });

  it("places by category lists restaurants nearest first", async () => {
    const res = await geo.placesByCategory("restaurant", "AREA-MC", 24.947, 67.182, 10);
    assert.ok(res.results.length > 0);
    const d = res.results.map((r) => r.distance_m ?? 0);
    assert.deepEqual(d, [...d].sort((a, b) => a - b));
  });

  it("routes between two points inside Malir Cantt", async () => {
    const res = await geo.route({ lat: 24.9472876, lon: 67.1822082 }, { lat: 24.9342727, lon: 67.1773624 });
    assert.ok(res.response, `no route: ${(res as { reason?: string }).reason}`);
    assert.ok(res.response.length_m > 500 && res.response.length_m < 10_000);
    assert.ok(res.response.edges.every((e) => !e.name.startsWith("[GENERATED]")));
    assert.ok(res.response.edges.every((e) => e.approximate === /^Gali /.test(e.name)));
    assert.match(res.response.caveat, /Estimate only/);
  });

  it("every map layer builds and hides generated names", async () => {
    for (const name of ["boundaries", "roads", "chowks", "gates", "places", "galis", "intersections"] as const) {
      const fc = await geo.layer(name);
      assert.ok(fc.features.length > 0, `${name} empty`);
      for (const f of fc.features as Array<{ properties: { name?: string | null } }>) {
        assert.ok(!(f.properties.name ?? "").startsWith("[GENERATED]"), `${name} leaks a generated name`);
      }
    }
    const roads = await geo.layer("roads");
    assert.equal(roads.features.length, 3756);
    const gates = await geo.layer("gates");
    assert.equal(gates.features.length, 2);
  });
});
