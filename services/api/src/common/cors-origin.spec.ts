import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isCorsOriginAllowed } from "./cors-origin";

describe("isCorsOriginAllowed", () => {
  it("allows the configured web origin and non-browser calls", () => {
    const env = {
      NODE_ENV: "production",
      CORS_ORIGINS: "https://commucircle.com",
      DEV_CORS_ANY: "true",
    };
    assert.equal(isCorsOriginAllowed(undefined, env), true);
    assert.equal(isCorsOriginAllowed("https://commucircle.com", env), true);
    assert.equal(isCorsOriginAllowed("https://evil.example", env), false);
    assert.equal(isCorsOriginAllowed("http://192.168.1.20:3000", env), false);
  });

  it("allows a private LAN origin only outside production", () => {
    assert.equal(
      isCorsOriginAllowed("http://192.168.1.20:3000", {
        NODE_ENV: "development",
        CORS_ORIGINS: "http://localhost:3000",
      }),
      true,
    );
  });
});
