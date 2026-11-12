import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { assertProductionRuntime } from "./production-security";

describe("assertProductionRuntime", () => {
  it("does not change local development", () => {
    assert.doesNotThrow(() =>
      assertProductionRuntime({
        NODE_ENV: "development",
        JWT_SECRET: "dev-change-me-commucircle-jwt-secret-min-32-chars",
        DEV_CORS_ANY: "true",
        COOKIE_SECURE: "false",
        DATABASE_URL:
          "postgresql://commucircle:commucircle@localhost:5433/commucircle",
      }),
    );
  });

  it("refuses local secrets when production is set", () => {
    assert.throws(() =>
      assertProductionRuntime({
        NODE_ENV: "production",
        JWT_SECRET: "dev-change-me-commucircle-jwt-secret-min-32-chars",
        DEV_CORS_ANY: "true",
        COOKIE_SECURE: "false",
        OTP_DEV_FIXED: "123456",
        DATABASE_URL:
          "postgresql://commucircle:commucircle@localhost:5433/commucircle",
      }),
    );
  });

  it("accepts a production env with replaced secrets", () => {
    assert.doesNotThrow(() =>
      assertProductionRuntime({
        NODE_ENV: "production",
        JWT_SECRET: "a".repeat(48),
        DEV_CORS_ANY: "false",
        COOKIE_SECURE: "true",
        DATABASE_URL: "postgresql://app:unique-secret@db:5432/commucircle",
      }),
    );
  });
});
