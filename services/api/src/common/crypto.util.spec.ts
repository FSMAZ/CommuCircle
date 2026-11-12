import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hashPassword, verifyPassword } from "./crypto.util";

describe("password hashing", () => {
  it("stores argon2id and rejects a wrong password", async () => {
    const hash = await hashPassword("correct-horse-1");
    assert.match(hash, /^\$argon2id\$/);
    assert.equal(await verifyPassword(hash, "correct-horse-1"), true);
    assert.equal(await verifyPassword(hash, "wrong-horse-1"), false);
    assert.equal(await verifyPassword("not-a-hash", "x"), false);
  });
});
