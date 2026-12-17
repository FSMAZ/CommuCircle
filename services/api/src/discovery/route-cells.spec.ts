import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { encodePolyline } from "../routing/osrm";
import { cellWithRing, routeCells } from "./route-cells";

/** Deterministic PRNG so failures reproduce. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function metres(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = 6_371_000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}

/** Distance from p to the polyline (dense sampling is enough for a test). */
function distToLine(p: { lat: number; lng: number }, line: Array<{ lat: number; lng: number }>) {
  let best = Infinity;
  for (let i = 0; i + 1 < line.length; i += 1) {
    const a = line[i]!;
    const b = line[i + 1]!;
    for (let t = 0; t <= 1; t += 0.01) best = Math.min(best, metres(p, { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t }));
  }
  return best;
}

function hits(routeSet: Set<string>, p: { lat: number; lng: number }) {
  return cellWithRing(p.lat, p.lng).some((c) => routeSet.has(c));
}

describe("route cell index", () => {
  it("finds every route whose road passes within 2.5 km of the rider (Karachi, random)", () => {
    const rand = rng(42);
    for (let n = 0; n < 150; n += 1) {
      const pts = Array.from({ length: 2 + Math.floor(rand() * 5) }, () => ({
        lat: 24.8 + rand() * 0.2,
        lng: 66.95 + rand() * 0.25,
      }));
      const route = {
        homeLat: pts[0]!.lat,
        homeLng: pts[0]!.lng,
        destLat: pts[pts.length - 1]!.lat,
        destLng: pts[pts.length - 1]!.lng,
        encodedPolyline: encodePolyline(pts.map((p) => [p.lng, p.lat] as [number, number])),
        stops: [],
      };
      const set = new Set(routeCells(route));
      for (let k = 0; k < 40; k += 1) {
        const rider = { lat: 24.75 + rand() * 0.3, lng: 66.9 + rand() * 0.35 };
        const d = distToLine(rider, pts);
        if (d <= 2_500) assert.ok(hits(set, rider), `rider ${d.toFixed(0)} m from route ${n} was not found`);
        if (d >= 12_000) assert.ok(!hits(set, rider), `rider ${d.toFixed(0)} m away should not be a candidate`);
      }
    }
  });

  it("files pickup stops even when the stored road skips them", () => {
    const route = {
      homeLat: 24.92,
      homeLng: 67.09,
      destLat: 24.86,
      destLng: 67.03,
      encodedPolyline: null,
      stops: [{ lat: 24.95, lng: 67.2 }],
    };
    assert.ok(hits(new Set(routeCells(route)), { lat: 24.951, lng: 67.201 }));
  });

  it("falls back to the straight home → stops → destination line without a polyline", () => {
    const set = new Set(routeCells({ homeLat: 24.92, homeLng: 67.09, destLat: 24.86, destLng: 67.03, encodedPolyline: null, stops: [] }));
    assert.ok(hits(set, { lat: 24.89, lng: 67.06 }));
    assert.ok(!hits(set, { lat: 25.4, lng: 68.37 }), "Hyderabad is not on a Karachi commute");
  });

  it("survives a corrupt polyline", () => {
    const cells = routeCells({ homeLat: 24.92, homeLng: 67.09, destLat: 24.86, destLng: 67.03, encodedPolyline: "\u0000bad", stops: [] });
    assert.ok(cells.length > 0);
  });
});
