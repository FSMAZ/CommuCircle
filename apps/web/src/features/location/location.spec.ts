import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { searchCuratedLandmarks } from "./curated-landmarks";
import {
  mergePlaceSuggestions,
  selectedFromDraft,
  selectedToPatch,
  suggestionMatchesQuery,
} from "./location-core";

describe("selectedFromDraft", () => {
  it("loads existing textual locations without coordinates", () => {
    assert.deepEqual(selectedFromDraft({ label: "Malir Cantt" }), {
      label: "Malir Cantt",
      lat: undefined,
      lng: undefined,
    });
  });

  it("loads saved coordinates when present", () => {
    assert.deepEqual(
      selectedFromDraft({ label: "Saddar", lat: 24.86, lng: 67.0 }),
      { label: "Saddar", lat: 24.86, lng: 67.0 },
    );
  });
});

describe("selectedToPatch", () => {
  it("persists label-only selections for backward compatibility", () => {
    assert.deepEqual(selectedToPatch({ label: "Jail Chowrangi" }), {
      area: "Jail Chowrangi",
    });
  });

  it("includes coordinates when available", () => {
    assert.deepEqual(
      selectedToPatch({ label: "Saddar", lat: 24.86, lng: 67.0 }),
      { area: "Saddar", lat: 24.86, lng: 67.0 },
    );
  });
});

describe("mergePlaceSuggestions", () => {
  it("deduplicates catalog and remote suggestions", () => {
    const merged = mergePlaceSuggestions(
      [
        {
          id: "a",
          label: "Saddar, Karachi",
          lat: 24.86,
          lng: 67.0,
          source: "catalog",
        },
      ],
      [
        {
          id: "b",
          label: "Saddar, Karachi",
          lat: 24.86,
          lng: 67.0,
          source: "nominatim",
        },
      ],
      5,
    );
    assert.equal(merged.length, 1);
  });

  it("keeps one row when the same place name has slightly different coordinates", () => {
    const merged = mergePlaceSuggestions(
      [],
      [
        {
          id: "a",
          label: "Clifton Block 3, Karachi, Pakistan",
          lat: 24.8131,
          lng: 67.0288,
          source: "nominatim",
        },
        {
          id: "b",
          label: "Clifton Block 3, Karachi, Pakistan",
          lat: 24.8144,
          lng: 67.0301,
          source: "nominatim",
        },
      ],
      8,
    );
    assert.equal(merged.length, 1);
    assert.equal(merged[0]?.id, "a");
  });
});

describe("Prestige Trade Centre search", () => {
  it("returns a real pin for prestige, centre, and center", () => {
    for (const query of [
      "prestige",
      "prestige trade",
      "prestige trade centre",
      "prestige trade center",
    ]) {
      const hits = searchCuratedLandmarks(query, 5);
      assert.equal(hits.length, 1, query);
      assert.match(hits[0]!.label, /Prestige Trade Centre/);
      assert.ok(hits[0]!.lat > 24.87 && hits[0]!.lat < 24.9);
      assert.ok(hits[0]!.lng > 67.04 && hits[0]!.lng < 67.07);
      assert.equal(suggestionMatchesQuery(hits[0]!.label, query), true);
    }
  });

  it("does not treat an unrelated address as Prestige", () => {
    assert.equal(searchCuratedLandmarks("jail chowrangi", 5).length, 0);
    assert.equal(
      suggestionMatchesQuery("Prestige Trade Centre", "my house near sea view"),
      false,
    );
  });
});
