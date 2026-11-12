import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildSearchText,
  isValidLatLng,
  isWithinCity,
  normalizePlaceText,
  parseCsv,
  validateSeedRow,
} from "../src/places/place-text";

const validRow = {
  slug: "khi-test-place",
  name: "Test Place",
  name_ur: "",
  aliases: "TP|Test Spot",
  category: "landmark",
  lat: "24.9",
  lng: "67.1",
  city_id: "karachi",
  area: "",
  address: "",
  verification: "desk_verified",
  is_active: "true",
  source: "test",
  source_license: "test-only",
  osm_id: "",
  wikidata_id: "",
  verified_at: "2026-11-10",
  notes: "",
};

test("normalizePlaceText lower-cases, strips punctuation and unifies spellings", () => {
  assert.equal(normalizePlaceText("  Gulshan-e-Iqbal, Block 13 "), "gulshan e iqbal block 13");
  assert.equal(normalizePlaceText("Nipa Chorangi"), "nipa chowrangi");
  assert.equal(normalizePlaceText("NED Univ."), "ned university");
  assert.equal(normalizePlaceText("Café & Bakery"), "cafe and bakery");
  assert.equal(normalizePlaceText("100%_off|x"), "100 off x"); // no LIKE wildcards / delimiters
  assert.equal(normalizePlaceText("جناح"), "جناح"); // Urdu kept
});

test("buildSearchText makes delimited, de-duplicated segments", () => {
  const s = buildSearchText({
    name: "Jinnah Hospital",
    aliases: ["JPMC", "jinnah hospital"],
    area: "Saddar",
  });
  assert.equal(s, "| jinnah hospital | jpmc | saddar |");
});

test("coordinate validation rejects out-of-range, non-finite and null island", () => {
  assert.equal(isValidLatLng(24.9, 67.1), true);
  assert.equal(isValidLatLng(91, 67), false);
  assert.equal(isValidLatLng(24, 181), false);
  assert.equal(isValidLatLng(Number.NaN, 67), false);
  assert.equal(isValidLatLng(0, 0), false);
  assert.equal(isValidLatLng("24.9", 67), false);
});

test("city bounds catch misplaced rows", () => {
  assert.equal(isWithinCity("karachi", 24.9, 67.1), true);
  assert.equal(isWithinCity("karachi", 31.5, 74.3), false); // Lahore
  assert.equal(isWithinCity("unknown-city", 24.9, 67.1), false);
});

test("parseCsv handles quotes, escaped quotes, commas and CRLF", () => {
  const rows = parseCsv('a,b,c\r\n"x, y","he said ""hi""",3\r\n');
  assert.deepEqual(rows, [{ a: "x, y", b: 'he said "hi"', c: "3" }]);
  assert.throws(() => parseCsv("a,b\n1,2,3\n"), /expected 2 columns/);
  assert.throws(() => parseCsv('a\n"open\n'), /unterminated/);
});

test("validateSeedRow accepts a valid verified row", () => {
  const r = validateSeedRow(validRow);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.deepEqual(r.record.aliases, ["TP", "Test Spot"]);
    assert.equal(r.record.lat, 24.9);
    assert.equal(r.record.isActive, true);
  }
});

test("validateSeedRow rejects bad coordinates, city mismatch and missing provenance", () => {
  const bad = (patch: Record<string, string>) => validateSeedRow({ ...validRow, ...patch });
  for (const [patch, pattern] of [
    [{ lat: "" }, /invalid coordinates/],
    [{ lat: "abc" }, /invalid coordinates/],
    [{ lat: "95" }, /invalid coordinates/],
    [{ lat: "31.5", lng: "74.3" }, /outside karachi bounds/],
    [{ source: "" }, /source/],
    [{ source_license: "" }, /source_license/],
    [{ slug: "Bad Slug" }, /invalid slug/],
    [{ category: "casino" }, /unknown category/],
  ] as const) {
    const r = bad(patch);
    assert.equal(r.ok, false, JSON.stringify(patch));
    if (!r.ok) assert.match(r.errors.join(";"), pattern);
  }
});

test("validateSeedRow never allows an unverified active row", () => {
  const r = validateSeedRow({ ...validRow, verification: "candidate", verified_at: "" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.errors.join(";"), /active rows must be desk_verified or field_verified/);

  const inactive = validateSeedRow({
    ...validRow,
    verification: "candidate",
    is_active: "false",
    verified_at: "",
  });
  assert.equal(inactive.ok, true);
});
