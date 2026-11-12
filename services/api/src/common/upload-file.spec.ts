import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { detectImageExt, uploadBasename } from "./upload-file";

describe("upload files", () => {
  it("accepts a generated image name and rejects traversal", () => {
    const name =
      "/11111111-1111-4111-8111-111111111111.jpg";
    assert.equal(
      uploadBasename(name),
      "11111111-1111-4111-8111-111111111111.jpg",
    );
    assert.equal(uploadBasename("/../.env"), null);
    assert.equal(uploadBasename("/%2e%2e/secrets.json"), null);
    assert.equal(uploadBasename("/notes.txt"), null);
  });

  it("recognizes real image headers", () => {
    assert.equal(detectImageExt(Buffer.from([0xff, 0xd8, 0xff, 0x00])), "jpg");
    assert.equal(
      detectImageExt(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])),
      "png",
    );
    assert.equal(detectImageExt(Buffer.from("GIF89aXXXX")), "gif");
    assert.equal(detectImageExt(Buffer.from("<html></html>")), null);
  });
});
