import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { MOBILITY_ASSET_KEYS } from "./asset-registry.ts";

test("each default vehicle key exists in the 3D manifest", () => {
  const manifest = JSON.parse(
    readFileSync(new URL("../../../public/assets/mobility/manifest.json", import.meta.url), "utf8"),
  );
  for (const key of Object.values(MOBILITY_ASSET_KEYS)) {
    assert.equal(typeof manifest.models[key], "object", key);
    assert.ok(manifest.models[key].lod["0"], key);
  }
});
