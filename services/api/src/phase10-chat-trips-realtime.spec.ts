import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CommuteTripStatus, RideRequestStatus } from "@prisma/client";

import {
  assertChatParticipant,
  canJoinChatForRequest,
  isChatEligibleStatus,
} from "./chat/chat-access-policy";
import { authorizeRealtimeChannelJoin } from "./realtime/ws-channel-auth";
import {
  assertFinishTrip,
  assertPauseTrip,
  assertResumeTrip,
  assertTripTransition,
  evaluateStartTrip,
} from "./trips/trip-lifecycle-policy";

describe("chat-access-policy", () => {
  const req = {
    riderAccountId: "rider-1",
    driverAccountId: "driver-1",
    status: RideRequestStatus.pending,
  };

  it("allows pending and accepted chat", () => {
    assert.equal(isChatEligibleStatus(RideRequestStatus.pending), true);
    assert.equal(isChatEligibleStatus(RideRequestStatus.accepted), true);
    assert.equal(isChatEligibleStatus(RideRequestStatus.declined), false);
  });

  it("blocks non-participants", () => {
    assert.throws(() => assertChatParticipant(req, "other"));
  });

  it("blocks closed requests", () => {
    assert.throws(() =>
      assertChatParticipant(
        { ...req, status: RideRequestStatus.cancelled },
        "rider-1",
      ),
    );
  });

  it("allows authorized participants on open requests", () => {
    assert.doesNotThrow(() => assertChatParticipant(req, "rider-1"));
    assert.equal(canJoinChatForRequest(req, "driver-1"), true);
    assert.equal(canJoinChatForRequest(req, "stranger"), false);
  });
});

describe("trip-lifecycle-policy", () => {
  it("creates when no trip exists", () => {
    assert.deepEqual(
      evaluateStartTrip({ existingOpen: null, existingSame: null }),
      { action: "create" },
    );
  });

  it("returns existing active trip idempotently", () => {
    const trip = {
      id: "trip-1",
      accountId: "driver-1",
      dailyRouteId: "route-1",
      serviceDate: "2026-09-14",
      status: CommuteTripStatus.active,
      startedAt: new Date(),
      pausedAt: null,
      finishedAt: null,
      liveLat: null,
      liveLng: null,
      liveHeading: null,
      liveAt: null,
    };
    const decision = evaluateStartTrip({
      existingOpen: trip,
      existingSame: trip,
    });
    assert.equal(decision.action, "return_existing");
  });

  it("rejects finished route for the day", () => {
    const decision = evaluateStartTrip({
      existingOpen: null,
      existingSame: {
        id: "trip-1",
        accountId: "driver-1",
        dailyRouteId: "route-1",
        serviceDate: "2026-09-14",
        status: CommuteTripStatus.finished,
        startedAt: new Date(),
        pausedAt: null,
        finishedAt: new Date(),
        liveLat: null,
        liveLng: null,
        liveHeading: null,
        liveAt: null,
      },
    });
    assert.equal(decision.action, "reject");
    assert.equal(decision.code, "TRIP_ALREADY_FINISHED");
  });

  it("blocks duplicate open trip on another route", () => {
    const decision = evaluateStartTrip({
      existingOpen: {
        id: "trip-1",
        accountId: "driver-1",
        dailyRouteId: "route-a",
        serviceDate: "2026-09-14",
        status: CommuteTripStatus.active,
        startedAt: new Date(),
        pausedAt: null,
        finishedAt: null,
        liveLat: null,
        liveLng: null,
        liveHeading: null,
        liveAt: null,
      },
      existingSame: null,
    });
    assert.equal(decision.action, "reject");
    assert.equal(decision.code, "TRIP_ALREADY_OPEN");
  });

  it("enforces explicit trip transitions", () => {
    assert.doesNotThrow(() =>
      assertTripTransition(CommuteTripStatus.active, CommuteTripStatus.paused),
    );
    assert.throws(() =>
      assertTripTransition(CommuteTripStatus.finished, CommuteTripStatus.active),
    );
    assert.throws(() => assertPauseTrip({ status: CommuteTripStatus.paused }));
    assert.throws(() => assertResumeTrip({ status: CommuteTripStatus.active }));
    assert.throws(() =>
      assertFinishTrip({ status: CommuteTripStatus.finished }),
    );
  });
});

describe("ws-channel-auth", () => {
  const prisma = {
    conversation: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        where.id === "conv-1"
          ? {
              riderAccountId: "rider-1",
              driverAccountId: "driver-1",
              rideRequestId: "req-1",
            }
          : null,
    },
    rideRequest: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        where.id === "req-1"
          ? {
              riderAccountId: "rider-1",
              driverAccountId: "driver-1",
              status: RideRequestStatus.pending,
            }
          : where.id === "req-closed"
            ? {
                riderAccountId: "rider-1",
                driverAccountId: "driver-1",
                status: RideRequestStatus.declined,
              }
            : null,
      findFirst: async () => null,
    },
    commuteTrip: {
      findUnique: async () => null,
    },
  };

  const blocks = {
    isBlockedEitherWay: async () => false,
  };

  it("allows own user channel regardless of launch", async () => {
    const result = await authorizeRealtimeChannelJoin(prisma, blocks, {
      accountId: "rider-1",
      channel: "user",
      id: "rider-1",
      launched: false,
    });
    assert.deepEqual(result, { ok: true });
  });

  it("blocks product channels pre-launch", async () => {
    const result = await authorizeRealtimeChannelJoin(prisma, blocks, {
      accountId: "rider-1",
      channel: "conversation",
      id: "conv-1",
      launched: false,
    });
    assert.deepEqual(result, { ok: false, code: "PRE_LAUNCH" });
  });

  it("allows authorized conversation join post-launch", async () => {
    const result = await authorizeRealtimeChannelJoin(prisma, blocks, {
      accountId: "rider-1",
      channel: "conversation",
      id: "conv-1",
      launched: true,
    });
    assert.deepEqual(result, { ok: true });
  });

  it("blocks unauthorized conversation join", async () => {
    const result = await authorizeRealtimeChannelJoin(prisma, blocks, {
      accountId: "stranger",
      channel: "conversation",
      id: "conv-1",
      launched: true,
    });
    assert.deepEqual(result, { ok: false, code: "FORBIDDEN_CONVERSATION" });
  });

  it("blocks booking channel for closed requests", async () => {
    const closedPrisma = {
      ...prisma,
      rideRequest: {
        findUnique: async ({ where }: { where: { id: string } }) =>
          where.id === "req-closed"
            ? {
                riderAccountId: "rider-1",
                driverAccountId: "driver-1",
                status: RideRequestStatus.declined,
              }
            : null,
        findFirst: async () => null,
      },
    };
    const result = await authorizeRealtimeChannelJoin(closedPrisma, blocks, {
      accountId: "rider-1",
      channel: "booking",
      id: "req-closed",
      launched: true,
    });
    assert.deepEqual(result, { ok: false, code: "FORBIDDEN_BOOKING" });
  });
});
