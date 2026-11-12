import assert from "node:assert/strict";
import { test } from "node:test";

import { commitLiveFix, fixFromLivePayload, followLiveFix } from "./live-follow.ts";

const home = { lat: 24.861689, lng: 67.0002659, recordedAt: 1_000, heading: 140, accuracy: 8 };

test("the first fix parks the model on that spot", () => {
  const motion = followLiveFix(null, home);
  assert.equal(motion.status, "stopped");
  assert.equal(motion.speed, 0);
  assert.equal(motion.lat, home.lat);
  assert.equal(motion.lng, home.lng);
});

test("a small GPS wobble does not move the model", () => {
  const wobble = { ...home, lat: home.lat + 0.00002, recordedAt: 2_000 };
  const motion = followLiveFix(home, wobble);
  assert.equal(motion.status, "stopped");
  assert.equal(motion.speed, 0);
  assert.equal(motion.lat, home.lat);
  assert.equal(motion.lng, home.lng);
});

test("repeated wobble still leaves the model on the accepted place", () => {
  const first = commitLiveFix(null, home);
  const second = commitLiveFix(first.committed, { ...home, lat: home.lat + 0.00003, recordedAt: 2_000 });
  const third = commitLiveFix(second.committed, { ...home, lat: home.lat + 0.00004, recordedAt: 3_000 });
  assert.equal(third.motion.status, "stopped");
  assert.equal(third.motion.lat, home.lat);
  assert.equal(third.motion.lng, home.lng);
});

test("a fix that has travelled moves the model to that fix", () => {
  const next = { ...home, lat: home.lat - 0.0004, lng: home.lng + 0.00035, recordedAt: 3_000, heading: null };
  const motion = followLiveFix(home, next);
  assert.equal(motion.status, "active");
  assert.ok(motion.speed > 5);
  assert.equal(motion.lat, next.lat);
  assert.equal(motion.lng, next.lng);
  assert.ok(motion.heading > 90 && motion.heading < 180);
});

test("stopping again holds the model on the last real place", () => {
  const arrived = { ...home, lat: home.lat - 0.0004, lng: home.lng + 0.00035, recordedAt: 3_000 };
  const still = { ...arrived, lat: arrived.lat + 0.00001, recordedAt: 6_000 };
  const motion = followLiveFix(arrived, still);
  assert.equal(motion.status, "stopped");
  assert.equal(motion.speed, 0);
  assert.equal(motion.lat, arrived.lat);
  assert.equal(motion.lng, arrived.lng);
});

test("an old fix cannot pull the model backwards", () => {
  const later = { ...home, lat: home.lat - 0.001, recordedAt: 8_000 };
  const stale = { ...home, recordedAt: 4_000 };
  const motion = followLiveFix(later, stale);
  assert.equal(motion.status, "stopped");
  assert.equal(motion.lat, later.lat);
});

test("a live trip payload is the same kind of fix", () => {
  const missing = fixFromLivePayload({ coordinate: null, recordedAt: null });
  assert.equal(missing, null);
  const fix = fixFromLivePayload({
    coordinate: { lat: home.lat, lng: home.lng },
    heading: 140,
    recordedAt: "2026-11-12T00:00:01.000Z",
    accuracy: 8,
  });
  assert.equal(fix.lat, home.lat);
  assert.equal(fix.recordedAt, Date.parse("2026-11-12T00:00:01.000Z"));
  const moved = fixFromLivePayload({
    coordinate: { lat: home.lat - 0.0004, lng: home.lng + 0.00035 },
    heading: 150,
    recordedAt: "2026-11-12T00:00:03.000Z",
    accuracy: 8,
  });
  const motion = followLiveFix(fix, moved);
  assert.equal(motion.status, "active");
  assert.equal(motion.lat, moved.lat);
});

test("a vague fix is not trusted just because the pin jumped", () => {
  const vague = { ...home, lat: home.lat - 0.00015, recordedAt: 2_000, accuracy: 80 };
  const motion = followLiveFix(home, vague);
  assert.equal(motion.status, "stopped");
  assert.equal(motion.lat, home.lat);
});
