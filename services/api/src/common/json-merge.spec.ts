import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { deepMergeJson } from "./json-merge";

describe("deepMergeJson", () => {
  it("preserves omitted nested fields", () => {
    const existing = {
      brand: "Toyota",
      model: "Corolla",
      vehicles: [{ id: "v1", photos: ["/uploads/a.jpg"] }],
      schedule: { days: ["Mon"], departAfter: "08:00" },
    };

    const merged = deepMergeJson(existing, { brand: "Honda" });

    assert.equal(merged.brand, "Honda");
    assert.equal(merged.model, "Corolla");
    assert.deepEqual(merged.vehicles, existing.vehicles);
    assert.deepEqual(merged.schedule, existing.schedule);
  });

  it("merges nested objects without dropping sibling keys", () => {
    const existing = {
      preferences: { womenPreferred: true, preferQuiet: false },
      commuteRoute: { from: "Home", to: "Office" },
    };

    const merged = deepMergeJson(existing, {
      preferences: { preferQuiet: true },
    });

    assert.deepEqual(merged.preferences, {
      womenPreferred: true,
      preferQuiet: true,
    });
    assert.deepEqual(merged.commuteRoute, existing.commuteRoute);
  });

  it("replaces arrays when provided in patch", () => {
    const existing = { routeStops: ["A", "B", "C"] };
    const merged = deepMergeJson(existing, { routeStops: ["X"] });
    assert.deepEqual(merged.routeStops, ["X"]);
  });

  it("starts from empty object when existing is null", () => {
    const merged = deepMergeJson(null, { gender: "female" });
    assert.deepEqual(merged, { gender: "female" });
  });
});
