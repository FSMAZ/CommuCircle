import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { safeReturnPath } from "./session";

describe("safeReturnPath", () => {
  it("allows relative careers paths", () => {
    assert.equal(
      safeReturnPath("/careers/junior-social-media-content-creator/apply"),
      "/careers/junior-social-media-content-creator/apply",
    );
  });

  it("rejects open redirects", () => {
    assert.equal(safeReturnPath("//evil.example"), null);
    assert.equal(safeReturnPath("https://evil.example"), null);
    assert.equal(safeReturnPath("http://evil.example"), null);
  });
});
