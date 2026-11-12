import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  karachiInstant,
  LAUNCH_DATE_ISO,
  readLaunchConfigFromEnv,
  resolveLaunchState,
  type LaunchConfig,
} from "./launch";

const baseConfig: LaunchConfig = {
  launchDateIso: LAUNCH_DATE_ISO,
  timezone: "Asia/Karachi",
  previewEnabled: true,
  previewAccountIds: ["tester-uuid"],
  previewEmails: ["tester@example.com"],
};

describe("resolveLaunchState calendar boundaries (Asia/Karachi)", () => {
  it("2026-09-13 23:59 PKT → PRE-LAUNCH for normal users", () => {
    const now = karachiInstant("2026-09-13", "23:59");
    const state = resolveLaunchState(now, baseConfig, {
      accountId: "user-1",
      accountRole: "user",
    });
    assert.equal(state.launched, false);
    assert.equal(state.preLaunch, true);
    assert.equal(state.calendarLaunched, false);
  });

  it("2026-09-14 00:00 PKT → POST-LAUNCH for everyone", () => {
    const now = karachiInstant("2026-09-14", "00:00");
    const state = resolveLaunchState(now, baseConfig, {
      accountId: "user-1",
      accountRole: "user",
    });
    assert.equal(state.launched, true);
    assert.equal(state.calendarLaunched, true);
    assert.equal(state.previewActive, false);
  });

  it("2026-09-14 00:01 PKT → POST-LAUNCH for everyone", () => {
    const now = karachiInstant("2026-09-14", "00:01");
    const state = resolveLaunchState(now, baseConfig, null);
    assert.equal(state.launched, true);
    assert.equal(state.calendarLaunched, true);
  });
});

describe("authorized launch preview before calendar launch", () => {
  const beforeLaunch = karachiInstant("2026-09-10", "12:00");

  it("normal user before launch → PRE-LAUNCH", () => {
    const state = resolveLaunchState(beforeLaunch, baseConfig, {
      accountId: "user-1",
      accountRole: "user",
    });
    assert.equal(state.launched, false);
    assert.equal(state.previewActive, false);
  });

  it("admin with preview enabled → POST-LAUNCH preview", () => {
    const state = resolveLaunchState(beforeLaunch, baseConfig, {
      accountId: "admin-1",
      accountRole: "admin",
      email: "admin@commucircle.local",
    });
    assert.equal(state.launched, true);
    assert.equal(state.previewActive, true);
    assert.equal(state.calendarLaunched, false);
  });

  it("normal user while preview enabled for admin → PRE-LAUNCH", () => {
    const state = resolveLaunchState(beforeLaunch, baseConfig, {
      accountId: "user-2",
      accountRole: "user",
      email: "member@example.com",
    });
    assert.equal(state.launched, false);
  });

  it("allowlisted tester account → POST-LAUNCH preview", () => {
    const state = resolveLaunchState(beforeLaunch, baseConfig, {
      accountId: "tester-uuid",
      accountRole: "user",
      email: "tester@example.com",
    });
    assert.equal(state.launched, true);
    assert.equal(state.previewActive, true);
  });

  it("admin without preview flag enabled → PRE-LAUNCH", () => {
    const state = resolveLaunchState(
      beforeLaunch,
      { ...baseConfig, previewEnabled: false },
      { accountId: "admin-1", accountRole: "admin" },
    );
    assert.equal(state.launched, false);
  });

  it("authorized tester after calendar launch → POST-LAUNCH without preview flag", () => {
    const now = karachiInstant("2026-09-14", "08:00");
    const state = resolveLaunchState(now, baseConfig, {
      accountId: "admin-1",
      accountRole: "admin",
    });
    assert.equal(state.launched, true);
    assert.equal(state.previewActive, false);
    assert.equal(state.calendarLaunched, true);
  });
});

describe("force pre-launch override", () => {
  it("keeps everyone in pre-launch even after calendar launch", () => {
    const now = karachiInstant("2026-09-20", "12:00");
    const state = resolveLaunchState(
      now,
      { ...baseConfig, forcePreLaunch: true },
      { accountId: "admin-1", accountRole: "admin" },
    );
    assert.equal(state.launched, false);
    assert.equal(state.calendarLaunched, true);
  });
});

describe("readLaunchConfigFromEnv", () => {
  it("reads preview flags from environment", () => {
    const prev = process.env.COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED;
    process.env.COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED = "true";
    try {
      const config = readLaunchConfigFromEnv();
      assert.equal(config.previewEnabled, true);
    } finally {
      if (prev === undefined) delete process.env.COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED;
      else process.env.COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED = prev;
    }
  });
});
