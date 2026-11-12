import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { sanitizePlainText } from "./text-sanitize";

describe("sanitizePlainText", () => {
  it("strips tags and control characters", () => {
    assert.equal(sanitizePlainText("  Ali <b>Khan</b>  "), "Ali Khan");
    assert.equal(sanitizePlainText("ok\u0000name"), "okname");
    assert.equal(sanitizePlainText("<script>alert(1)</script>"), "alert(1)");
  });
});
