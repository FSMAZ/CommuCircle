import assert from "node:assert/strict";
import { test } from "node:test";
import { zonesTouch } from "../src/discovery/hex-cell";

test("a Karachi rider does not see a Lahore point", () => {
  assert.equal(
    zonesTouch({ lat: 24.86, lng: 67.01 }, [{ lat: 31.52, lng: 74.35 }]),
    false,
  );
});

test("a point on the same block stays visible", () => {
  assert.equal(
    zonesTouch({ lat: 24.86, lng: 67.01 }, [{ lat: 24.865, lng: 67.02 }]),
    true,
  );
});
