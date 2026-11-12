/**
 * Creates Captain + Circler preview test accounts (production-safe).
 * Requires PREVIEW_TEST_SEED=yes and PREVIEW_TEST_PASSWORD (12+ chars).
 *
 * Usage (inside API container):
 *   PREVIEW_TEST_SEED=yes PREVIEW_TEST_PASSWORD='...' node prisma/ensure-preview-test-users.js
 */
const { PrismaClient, AccountRole, OnboardingState } = require("@prisma/client");
const argon2 = require("argon2");

const CAPTAIN_EMAIL =
  (process.env.PREVIEW_CAPTAIN_EMAIL || "test.captain@commucircle.com").toLowerCase();
const CIRCLER_EMAIL =
  (process.env.PREVIEW_CIRCLER_EMAIL || "test.circler@commucircle.com").toLowerCase();

async function upsertTestUser(prisma, { email, passwordHash, hasVehicle, displayName }) {
  const now = new Date();
  const account = await prisma.account.upsert({
    where: { email },
    update: {
      passwordHash,
      emailVerifiedAt: now,
      onboardingState: OnboardingState.completed,
      role: AccountRole.user,
    },
    create: {
      email,
      passwordHash,
      role: AccountRole.user,
      emailVerifiedAt: now,
      onboardingState: OnboardingState.completed,
      profile: {
        create: {
          displayName,
          hasVehicle,
          setupCompletedAt: now,
          setupStep: "complete",
          detailsSetupCompletedAt: now,
          riderSetupCompletedAt: now,
          ...(hasVehicle
            ? {
                driverSetupCompletedAt: now,
                reviewStatus: "approved",
              }
            : {}),
          commutePrefs: {
            cityName: "Karachi",
            days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
            weeklyScheduleCompletedAt: now.toISOString(),
          },
          homeArea: "Malir Cantt",
          workArea: "Saddar",
          homeLat: 24.9435,
          homeLng: 67.209,
          workLat: 24.8915,
          workLng: 67.0615,
        },
      },
    },
    include: { profile: true },
  });

  if (!account.profile) {
    await prisma.profile.create({
      data: {
        accountId: account.id,
        displayName,
        hasVehicle,
        setupCompletedAt: now,
        setupStep: "complete",
        detailsSetupCompletedAt: now,
        riderSetupCompletedAt: now,
        ...(hasVehicle
          ? {
              driverSetupCompletedAt: now,
              reviewStatus: "approved",
            }
          : {}),
        commutePrefs: {
          cityName: "Karachi",
          days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
          weeklyScheduleCompletedAt: now.toISOString(),
        },
        homeArea: "Malir Cantt",
        workArea: "Saddar",
        homeLat: 24.9435,
        homeLng: 67.209,
        workLat: 24.8915,
        workLng: 67.0615,
      },
    });
  } else {
    await prisma.profile.update({
      where: { accountId: account.id },
      data: {
        hasVehicle,
        setupCompletedAt: account.profile.setupCompletedAt ?? now,
        detailsSetupCompletedAt: account.profile.detailsSetupCompletedAt ?? now,
        riderSetupCompletedAt: account.profile.riderSetupCompletedAt ?? now,
        ...(hasVehicle
          ? {
              driverSetupCompletedAt: now,
              reviewStatus: "approved",
            }
          : {
              driverSetupCompletedAt: null,
            }),
      },
    });
  }

  for (const c of [
    { code: "terms", version: "v1" },
    { code: "privacy", version: "v1" },
  ]) {
    await prisma.consentAcknowledgement.upsert({
      where: {
        accountId_consentCode_consentVersion: {
          accountId: account.id,
          consentCode: c.code,
          consentVersion: c.version,
        },
      },
      update: {},
      create: {
        accountId: account.id,
        consentCode: c.code,
        consentVersion: c.version,
      },
    });
  }

  return account;
}

async function main() {
  if (process.env.PREVIEW_TEST_SEED !== "yes") {
    console.error("Refusing — set PREVIEW_TEST_SEED=yes to create preview test users.");
    process.exit(1);
  }

  const password = process.env.PREVIEW_TEST_PASSWORD?.trim() ?? "";
  if (password.length < 12) {
    console.error("PREVIEW_TEST_PASSWORD must be at least 12 characters.");
    process.exit(1);
  }

  const prisma = new PrismaClient();
  const passwordHash = await argon2.hash(password);

  const captain = await upsertTestUser(prisma, {
    email: CAPTAIN_EMAIL,
    passwordHash,
    hasVehicle: true,
    displayName: "Preview Captain",
  });

  const circler = await upsertTestUser(prisma, {
    email: CIRCLER_EMAIL,
    passwordHash,
    hasVehicle: false,
    displayName: "Preview Circler",
  });

  console.log("--- Preview test users ready ---");
  console.log(`Captain: ${CAPTAIN_EMAIL} (${captain.id})`);
  console.log(`Circler: ${CIRCLER_EMAIL} (${circler.id})`);
  console.log("Add these emails to COMMUCIRCLE_LAUNCH_PREVIEW_EMAILS for pre-launch product access.");
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  process.exit(1);
});
