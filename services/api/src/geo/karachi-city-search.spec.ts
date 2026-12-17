import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  karachiCityPlaceCount,
  nearestKarachiCityPlace,
  searchKarachiCityPlaces,
} from "./karachi-city-search";

describe("karachi-city-search", () => {
  it("loads a non-empty Photon-sourced catalogue", () => {
    assert.ok(karachiCityPlaceCount() >= 300);
  });

  it("finds Aman Tower and Korangi Crossing without inventing coords", () => {
    const aman = searchKarachiCityPlaces("aman tower", 5);
    assert.ok(aman.some((h) => /aman/i.test(h.label)));
    assert.ok(aman[0]!.lat > 24.8 && aman[0]!.lat < 24.83);
    assert.equal(aman[0]!.source, "area");

    const cross = searchKarachiCityPlaces("korangi crossing", 5);
    assert.ok(cross.some((h) => /korangi crossing/i.test(h.label)));
  });

  it("returns mosques and bakeries for neighbourhood queries", () => {
    const mosques = searchKarachiCityPlaces("mosque korangi", 8);
    assert.ok(mosques.length >= 1);
    assert.ok(
      mosques.some((h) => h.category === "MOSQUE" || /mosque|masjid/i.test(h.label)),
    );

    const bakery = searchKarachiCityPlaces("bakery pechs", 8);
    assert.ok(bakery.some((h) => h.category === "BAKERY" || /bakery/i.test(h.label)));
  });

  it("covers Surjani, Orangi, Landhi and Defence", () => {
    for (const q of ["surjani", "orangi town", "landhi", "dha phase 5"]) {
      const hits = searchKarachiCityPlaces(q, 5);
      assert.ok(hits.length >= 1, `expected hits for ${q}`);
    }
  });

  it("finds famous Korangi spots: Tea Point, Abuzar Bakery, Khan Medical", () => {
    const tea = searchKarachiCityPlaces("tea point", 5);
    assert.ok(tea.some((h) => /tea point/i.test(h.label)));

    const bakery = searchKarachiCityPlaces("abuzar bakery", 5);
    assert.ok(bakery.some((h) => /abu\s*zar|abuzar/i.test(h.label)));

    const med = searchKarachiCityPlaces("khan medical", 5);
    assert.ok(med.some((h) => /khan medical/i.test(h.label)));
  });

  it("covers SEF / Saddar / Defence corridor landmarks", () => {
    for (const q of [
      "indus chowrangi",
      "imtiaz qayyumabad",
      "kababjees",
      "a-one",
      "governor house",
      "scout auditorium",
      "iqra university",
      "baloch pul",
      "ftc",
      "tariq road",
      "bahria icon",
      "hussainabad",
    ]) {
      const hits = searchKarachiCityPlaces(q, 5);
      assert.ok(hits.length >= 1, `expected hits for ${q}`);
    }
  });

  it("finds Bilal/Murtaza/Brooks chowrangis, SEF offices, Model Colony, Saddar icons", () => {
    for (const q of [
      "bilal chowrangi",
      "murtaza chowrangi",
      "brooks chowrangi",
      "vita chowrangi",
      "pak qatar",
      "ibex tower",
      "anum estate",
      "model colony",
      "st patrick",
      "student biryani",
      "zaibunnisa",
    ]) {
      const hits = searchKarachiCityPlaces(q, 5);
      assert.ok(hits.length >= 1, `expected hits for ${q}`);
    }
  });

  it("returns multiple branches for Allah Raazi, Party, Zam Zam", () => {
    const allah = searchKarachiCityPlaces("allah raazi", 8);
    assert.ok(allah.filter((h) => /allah raazi/i.test(h.label)).length >= 2);

    const party = searchKarachiCityPlaces("party", 8);
    assert.ok(party.some((h) => /party/i.test(h.label) && /korangi/i.test(h.label)));

    const zam = searchKarachiCityPlaces("zam zam", 8);
    assert.ok(zam.length >= 2);
  });

  it("finds Hanif Rajput, Cantt Bazar, and Check Post 6 in Malir Cantt", () => {
    const hanif = searchKarachiCityPlaces("hanif rajput", 5);
    assert.ok(hanif.some((h) => /hanif rajput/i.test(h.label)));

    const bazar = searchKarachiCityPlaces("cantt bazar", 5);
    assert.ok(bazar.some((h) => /cantt baz/i.test(h.label)));

    const cp6 = searchKarachiCityPlaces("check post 6", 5);
    assert.ok(cp6.some((h) => /check\s*post\s*6|cp6/i.test(h.label)));
  });

  it("finds Prestige Trade Centre by centre or center spelling", () => {
    for (const q of [
      "prestige trade",
      "prestige trade centre",
      "prestige trade center",
      "prestige",
    ]) {
      const hits = searchKarachiCityPlaces(q, 5);
      assert.ok(
        hits.some((h) => /prestige trade/i.test(h.label)),
        `expected Prestige Trade Centre for ${q}`,
      );
      const hit = hits.find((h) => /prestige trade/i.test(h.label))!;
      assert.ok(hit.lat > 24.87 && hit.lat < 24.9);
      assert.ok(hit.lng > 67.04 && hit.lng < 67.07);
      assert.equal(hit.approximate, false);
    }
  });

  it("finds a nearby curated POI for a map pin", () => {
    const near = nearestKarachiCityPlace(24.83452, 67.15597, 80);
    assert.ok(near);
    assert.match(near!.name, /tea point/i);
  });

  it("names Mustufa Masjid when the pin is on Sector 35/A mosque", () => {
    const hits = searchKarachiCityPlaces("mustufa masjid", 5);
    assert.ok(hits.some((h) => /mustuf|mustaf/i.test(h.label)));

    const near = nearestKarachiCityPlace(24.83348, 67.154027, 45);
    assert.ok(near);
    assert.match(near!.name, /mustuf|mustaf/i);
  });

  it("does not label a nearby house pin as Mustufa Masjid", () => {
    // ~90m away from the mosque catalogue point — residential gali, not the masjid.
    const near = nearestKarachiCityPlace(24.8341, 67.1547, 45);
    assert.equal(near, null);
  });
});
