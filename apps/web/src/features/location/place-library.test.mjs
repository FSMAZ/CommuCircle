import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildSuggestGroups,
  emptyLibrary,
  flattenSuggestGroups,
  isSpecificAddress,
  saveInLibrary,
  saveLabelInLibrary,
} from "./place-library.ts";

const korangi = [
  { id: "town", label: "Korangi, Karachi, Sindh", lat: 24.83, lng: 67.14 },
  { id: "n4", label: "Korangi No 4, Landhi Road, Korangi, Karachi", lat: 24.82, lng: 67.15 },
  { id: "n1", label: "Korangi No 1, Korangi, Karachi", lat: 24.84, lng: 67.12 },
  { id: "n6", label: "Korangi 6, Landhi Road, Korangi, Karachi", lat: 24.81, lng: 67.13 },
  { id: "shop", label: "Madina Store, Landhi Road, Korangi, Karachi", lat: 24.825, lng: 67.145 },
];

test("a broad area search lists numbered parts before other places", () => {
  const groups = buildSuggestGroups({
    query: "Korangi",
    places: korangi,
    library: emptyLibrary(),
    recent: [],
  });
  assert.deepEqual(
    groups.map((group) => group.title),
    ["Areas", "Places"],
  );
  assert.deepEqual(
    groups[0].rows.map((row) => row.title),
    ["Korangi No 1", "Korangi No 4", "Korangi 6"],
  );
  assert.equal(groups[1].rows[0].title, "Korangi");
});

test("a specific address is one nearby list that can be saved", () => {
  assert.equal(isSpecificAddress("House D-46 Sector 31 E"), true);
  assert.equal(isSpecificAddress("Korangi"), false);
  const library = saveInLibrary(
    emptyLibrary(),
    {
      label: "House D-46, Sector 31 E, Korangi, Karachi",
      lat: 24.826,
      lng: 67.11,
    },
    "home",
  );
  const groups = buildSuggestGroups({
    query: "House D-46",
    places: [
      {
        id: "house",
        label: "Alina Complex, House no D-46, Sector 31 E, Korangi",
        lat: 24.827,
        lng: 67.111,
      },
    ],
    library,
    recent: [],
  });
  assert.equal(groups[0].title, "Saved");
  assert.equal(groups[0].rows[0].category, "home");
  assert.equal(groups[1].title, "Nearby options");
});

test("an address with no map pin can still be saved as Home", () => {
  const library = saveLabelInLibrary(emptyLibrary(), "b178 sec35A", "home");
  const groups = buildSuggestGroups({
    query: "b178",
    places: [],
    library,
    recent: [],
  });
  assert.equal(groups[0].title, "Saved");
  assert.equal(groups[0].rows[0].title, "b178 sec35A");
  assert.equal(groups[0].rows[0].category, "home");
  assert.equal(groups[0].rows[0].lat, null);
});

test("Home is one place, and an empty search shows it before recent", () => {
  const once = saveInLibrary(
    emptyLibrary(),
    { label: "Korangi No 4, Karachi", lat: 24.82, lng: 67.15 },
    "home",
  );
  const replaced = saveInLibrary(
    once,
    { label: "Clifton, Karachi", lat: 24.81, lng: 67.03 },
    "home",
  );
  assert.equal(replaced.home?.label, "Clifton, Karachi");
  const groups = buildSuggestGroups({
    query: "",
    places: [],
    library: replaced,
    recent: [{ id: "pin:24.8600:67.0100", label: "Saddar, Karachi", lat: 24.86, lng: 67.01 }],
  });
  const flat = flattenSuggestGroups(groups);
  assert.equal(flat[0].title, "Clifton");
  assert.equal(flat[0].category, "home");
  assert.equal(flat[1].title, "Saddar");
});
