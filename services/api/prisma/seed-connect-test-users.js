/**
 * Isolated Connect dummy accounts for local QA only.
 * Refuses NODE_ENV=production. Idempotent upsert (no wipe of unrelated data).
 *
 *   node prisma/seed-connect-test-users.js
 *   node prisma/seed-connect-test-users.js --cleanup
 */
const { PrismaClient, AccountRole, OnboardingState } = require("@prisma/client");
const argon2 = require("argon2");

const PASSWORD = process.env.CONNECT_TEST_PASSWORD || "ConnectTest1!";
const USERS = [
  { email: "test.captain1@commucircle.test", name: "Test Captain One", persona: "driver" },
  { email: "test.circler1@commucircle.test", name: "Test Circler One", persona: "rider" },
  { email: "test.circler2@commucircle.test", name: "Test Circler Two", persona: "rider" },
  { email: "test.groupadmin@commucircle.test", name: "Test Group Admin", persona: "driver" },
  { email: "test.groupmember@commucircle.test", name: "Test Group Member", persona: "rider" },
];

async function cleanup(prisma) {
  const emails = USERS.map((u) => u.email);
  const existing = await prisma.account.findMany({
    where: { email: { in: emails } },
    select: { id: true, email: true },
  });
  for (const a of existing) {
    await prisma.account.delete({ where: { id: a.id } });
    console.log("Removed", a.email);
  }
  console.log(`Cleanup done (${existing.length} accounts).`);
}

const COMMUTE_PREFS = {
  days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  leaveAfter: "08:00",
  leaveBefore: "18:00",
  weeklyScheduleCompletedAt: new Date().toISOString(),
};

async function ensureConsents(prisma, accountId, now) {
  for (const c of [
    { consentCode: "terms", consentVersion: "v1" },
    { consentCode: "privacy", consentVersion: "v1" },
  ]) {
    await prisma.consentAcknowledgement.upsert({
      where: {
        accountId_consentCode_consentVersion: {
          accountId,
          consentCode: c.consentCode,
          consentVersion: c.consentVersion,
        },
      },
      create: { accountId, ...c, acceptedAt: now },
      update: { acceptedAt: now },
    });
  }
}

async function upsertUser(prisma, passwordHash, now, u) {
  const profileData = {
    displayName: u.name,
    persona: u.persona,
    hasVehicle: u.persona === "driver",
    setupCompletedAt: now,
    identityCompletedAt: now,
    detailsSetupCompletedAt: now,
    setupStep: "done",
    commutePrefs: COMMUTE_PREFS,
  };
  const existing = await prisma.account.findUnique({ where: { email: u.email } });
  if (existing) {
    await prisma.account.update({
      where: { id: existing.id },
      data: {
        passwordHash,
        emailVerifiedAt: now,
        phoneVerifiedAt: now,
        onboardingState: OnboardingState.completed,
        profile: {
          upsert: {
            create: profileData,
            update: profileData,
          },
        },
      },
    });
    await ensureConsents(prisma, existing.id, now);
    return existing.id;
  }
  const account = await prisma.account.create({
    data: {
      email: u.email,
      passwordHash,
      role: AccountRole.user,
      emailVerifiedAt: now,
      phoneVerifiedAt: now,
      phoneE164: `+92300${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`,
      onboardingState: OnboardingState.completed,
      profile: {
        create: profileData,
      },
    },
  });
  await ensureConsents(prisma, account.id, now);
  return account.id;
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing Connect test seed in production.");
    process.exit(1);
  }
  const prisma = new PrismaClient();
  try {
    if (process.argv.includes("--cleanup")) {
      await cleanup(prisma);
      return;
    }
    const passwordHash = await argon2.hash(PASSWORD);
    const now = new Date();
    const ids = {};
    for (const u of USERS) {
      ids[u.email] = await upsertUser(prisma, passwordHash, now, u);
      console.log("Ready", u.email, ids[u.email]);
    }

    const captainId = ids["test.captain1@commucircle.test"];
    const circlerId = ids["test.circler1@commucircle.test"];

    let conversation = await prisma.conversation.findFirst({
      where: {
        rideRequestId: null,
        riderAccountId: circlerId,
        driverAccountId: captainId,
      },
    });
    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          riderAccountId: circlerId,
          driverAccountId: captainId,
          kind: "direct",
          title: "Connect QA thread",
        },
      });
    }

    const msgCount = await prisma.chatMessage.count({
      where: { conversationId: conversation.id },
    });
    if (msgCount === 0) {
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { messageSeq: 2 },
      });
      await prisma.chatMessage.createMany({
        data: [
          {
            conversationId: conversation.id,
            senderAccountId: circlerId,
            body: "Hi Captain — Connect QA seed message.",
            type: "text",
            seq: BigInt(1),
            clientMessageId: "seed-msg-1",
          },
          {
            conversationId: conversation.id,
            senderAccountId: captainId,
            body: "Hello Circler — seed reply for screenshots.",
            type: "text",
            seq: BigInt(2),
            clientMessageId: "seed-msg-2",
          },
        ],
      });
    }

    const out = {
      password: PASSWORD,
      conversationId: conversation.id,
      users: USERS.map((u) => ({ email: u.email, accountId: ids[u.email] })),
      seededAt: now.toISOString(),
      note: "Local test only. Run with --cleanup to remove.",
    };
    const fs = require("fs");
    const path = require("path");
    const dest = path.join(
      __dirname,
      "../../../Docs/communication-evidence/reports/connect-test-users.local.json",
    );
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, JSON.stringify(out, null, 2));
    console.log("--- Connect test users ready ---");
    console.log(`Conversation: ${conversation.id}`);
    console.log(`Password:     ${PASSWORD}`);
    console.log(`Manifest:     ${dest}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
