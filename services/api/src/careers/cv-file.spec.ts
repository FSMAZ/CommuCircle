import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectCvKind, isAllowedCvExt, isAllowedCvMime } from "./cv-file";

describe("cv-file", () => {
  it("detects PDF magic bytes", () => {
    assert.equal(detectCvKind(Buffer.from("%PDF-1.7")), "pdf");
  });

  it("detects DOCX zip header", () => {
    assert.equal(detectCvKind(Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0])), "docx");
  });

  it("rejects random bytes", () => {
    assert.equal(detectCvKind(Buffer.from("not-a-cv")), null);
  });

  it("allows pdf/doc/docx extensions and mime", () => {
    assert.equal(isAllowedCvExt(".pdf"), true);
    assert.equal(isAllowedCvExt(".exe"), false);
    assert.equal(isAllowedCvMime("application/pdf"), true);
    assert.equal(isAllowedCvMime("image/png"), false);
  });
});
