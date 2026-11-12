import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { partnerCategory, partnerVisible } from "./partner-visibility";

describe("partner visibility", () => {
  it("groups the registered vehicle names", () => {
    assert.equal(partnerCategory("sedan"), "car");
    assert.equal(partnerCategory("hatchback"), "car");
    assert.equal(partnerCategory("van"), "car");
    assert.equal(partnerCategory("bike"), "bike");
    assert.equal(partnerCategory("rickshaw"), "rickshaw");
    assert.equal(partnerCategory("walk"), "walk");
    assert.equal(partnerCategory(null), "other");
  });

  it("shows every vehicle on All, and only the chosen vehicle on a filter", () => {
    assert.equal(partnerVisible("all", "sedan"), true);
    assert.equal(partnerVisible("all", "bike"), true);
    assert.equal(partnerVisible("all", "rickshaw"), true);
    assert.equal(partnerVisible("all", null), true);
    assert.equal(partnerVisible("car", "sedan"), true);
    assert.equal(partnerVisible("car", "bike"), false);
    assert.equal(partnerVisible("car", "rickshaw"), false);
    assert.equal(partnerVisible("bike", "motorcycle"), true);
    assert.equal(partnerVisible("rickshaw", "auto"), true);
  });

  it("shows a person only in walk mode", () => {
    assert.equal(partnerVisible("walk", "walk"), true);
    assert.equal(partnerVisible("walk", "sedan"), false);
    assert.equal(partnerVisible("walk", "bike"), false);
    assert.equal(partnerVisible("all", "pedestrian"), false);
    assert.equal(partnerVisible("car", "pedestrian"), false);
  });
});
