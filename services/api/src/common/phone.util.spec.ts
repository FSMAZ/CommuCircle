import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isValidE164, normalizePhoneE164 } from "./phone.util";

describe("normalizePhoneE164", () => {
  it("converts Pakistan local mobiles to E.164", () => {
    assert.equal(normalizePhoneE164("03001234567"), "+923001234567");
  });

  it("accepts already-international Pakistan numbers", () => {
    assert.equal(normalizePhoneE164("+92 300 1234567"), "+923001234567");
    assert.equal(normalizePhoneE164("923001234567"), "+923001234567");
  });

  it("does not invent a single hardcoded number", () => {
    assert.equal(normalizePhoneE164("03111234567"), "+923111234567");
    assert.notEqual(normalizePhoneE164("03001234567"), "+923111234567");
  });
});

describe("isValidE164", () => {
  it("accepts E.164 mobiles", () => {
    assert.equal(isValidE164("+923001234567"), true);
  });

  it("rejects incomplete values", () => {
    assert.equal(isValidE164("03001234567"), false);
    assert.equal(isValidE164(""), false);
  });
});
