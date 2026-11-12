import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  assertAdminSeedAllowed,
  assertDbWipeAllowed,
  resolveOtpCode,
} from "./production-safety";

describe("production-safety guards", () => {
  it("blocks db:wipe-users without explicit confirmation", () => {
    assert.throws(() => assertDbWipeAllowed({ NODE_ENV: "development" }));
    assert.throws(() =>
      assertDbWipeAllowed({
        NODE_ENV: "production",
        DB_WIPE_CONFIRM: "yes",
      }),
    );
    assert.doesNotThrow(() =>
      assertDbWipeAllowed({
        NODE_ENV: "development",
        DB_WIPE_CONFIRM: "yes",
      }),
    );
    assert.doesNotThrow(() =>
      assertDbWipeAllowed({
        NODE_ENV: "production",
        DB_WIPE_CONFIRM: "yes",
        DB_WIPE_ALLOW_PRODUCTION: "yes",
      }),
    );
  });

  it("blocks OTP_DEV_FIXED in production", () => {
    assert.throws(() =>
      resolveOtpCode({ NODE_ENV: "production", OTP_DEV_FIXED: "123456" }),
    );
    assert.equal(
      resolveOtpCode({ NODE_ENV: "development", OTP_DEV_FIXED: "123456" }),
      "123456",
    );
    assert.equal(resolveOtpCode({ NODE_ENV: "development" }), null);
  });

  it("requires strong admin password in production seed", () => {
    assert.throws(() =>
      assertAdminSeedAllowed({ NODE_ENV: "production", ADMIN_PASSWORD: "" }),
    );
    assert.throws(() =>
      assertAdminSeedAllowed({
        NODE_ENV: "production",
        ADMIN_PASSWORD: "CcLivePreview!2026",
      }),
    );
    const ok = assertAdminSeedAllowed({
      NODE_ENV: "production",
      ADMIN_PASSWORD: "Str0ng!Prod2026",
    });
    assert.equal(ok.rotatePassword, false);
    assert.equal(ok.password, "Str0ng!Prod2026");
  });

  it("allows dev admin seed with default password", () => {
    const dev = assertAdminSeedAllowed({ NODE_ENV: "development" });
    assert.equal(dev.password, "CcLivePreview!2026");
    assert.equal(dev.rotatePassword, true);
  });
});
