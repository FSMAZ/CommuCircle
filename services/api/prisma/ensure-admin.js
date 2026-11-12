const { PrismaClient, AccountRole, OnboardingState } = require("@prisma/client");
const argon2 = require("argon2");

function assertAdminSeedAllowed() {
  const email = (process.env.ADMIN_EMAIL || "admin@commucircle.com").toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim() ?? "";
  const isProd = process.env.NODE_ENV === "production";
  const defaultPassword = "CcLivePreview!2026";

  if (isProd && !password) {
    throw new Error(
      "ADMIN_PASSWORD is required when seeding admin in production.",
    );
  }
  if (isProd && password === defaultPassword) {
    throw new Error(
      "Refusing default admin password in production — set a strong ADMIN_PASSWORD.",
    );
  }

  return {
    email,
    password: password || defaultPassword,
    rotatePassword: process.env.ADMIN_SEED_ROTATE === "true" || !isProd,
  };
}

async function main() {
  const prisma = new PrismaClient();
  let seedConfig;
  try {
    seedConfig = assertAdminSeedAllowed();
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }

  const email = seedConfig.email;
  const password = seedConfig.password;
  const passwordHash = await argon2.hash(password);
  const now = new Date();

  const existing = await prisma.account.findUnique({ where: { email } });

  const previewCaptain =
    process.env.ADMIN_PREVIEW_CAPTAIN !== "false";

  const profileCaptainFields = previewCaptain
    ? {
        hasVehicle: true,
        driverSetupCompletedAt: now,
        reviewStatus: "approved",
        homeLat: 24.9435,
        homeLng: 67.209,
        workLat: 24.8915,
        workLng: 67.0615,
      }
    : { hasVehicle: false };

  const admin = await prisma.account.upsert({
    where: { email },
    update: {
      role: AccountRole.admin,
      ...(seedConfig.rotatePassword ? { passwordHash } : {}),
      emailVerifiedAt: now,
      onboardingState: OnboardingState.completed,
    },
    create: {
      email,
      passwordHash,
      role: AccountRole.admin,
      emailVerifiedAt: now,
      onboardingState: OnboardingState.completed,
      profile: {
        create: {
          displayName: "CommuCircle Admin",
          setupCompletedAt: now,
          setupStep: "complete",
          detailsSetupCompletedAt: now,
          riderSetupCompletedAt: now,
          ...profileCaptainFields,
          commutePrefs: {
            cityName: "Karachi",
            days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
            weeklyScheduleCompletedAt: now.toISOString(),
          },
          homeArea: "Malir Cantt",
          workArea: "Saddar",
        },
      },
    },
    include: { profile: true },
  });

  if (!admin.profile) {
    await prisma.profile.create({
      data: {
        accountId: admin.id,
        displayName: "CommuCircle Admin",
        setupCompletedAt: now,
        setupStep: "complete",
        detailsSetupCompletedAt: now,
        riderSetupCompletedAt: now,
        ...profileCaptainFields,
        commutePrefs: {
          cityName: "Karachi",
          days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
          weeklyScheduleCompletedAt: now.toISOString(),
        },
        homeArea: "Malir Cantt",
        workArea: "Saddar",
      },
    });
  } else {
    await prisma.profile.update({
      where: { accountId: admin.id },
      data: {
        setupCompletedAt: admin.profile.setupCompletedAt ?? now,
        detailsSetupCompletedAt: admin.profile.detailsSetupCompletedAt ?? now,
        riderSetupCompletedAt: admin.profile.riderSetupCompletedAt ?? now,
        ...(previewCaptain
          ? {
              hasVehicle: true,
              driverSetupCompletedAt:
                admin.profile.driverSetupCompletedAt ?? now,
              reviewStatus: "approved",
              homeLat: admin.profile.homeLat ?? 24.9435,
              homeLng: admin.profile.homeLng ?? 67.209,
              workLat: admin.profile.workLat ?? 24.8915,
              workLng: admin.profile.workLng ?? 67.0615,
            }
          : {}),
        commutePrefs: admin.profile.commutePrefs ?? {
          cityName: "Karachi",
          days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
          weeklyScheduleCompletedAt: now.toISOString(),
        },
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
          accountId: admin.id,
          consentCode: c.code,
          consentVersion: c.version,
        },
      },
      update: {},
      create: {
        accountId: admin.id,
        consentCode: c.code,
        consentVersion: c.version,
      },
    });
  }

  console.log("--- CommuCircle admin ready ---");
  console.log(`Email:    ${email}`);
  console.log(
    `Password: ${seedConfig.rotatePassword ? "(set/rotated)" : "(unchanged — existing admin)"}`,
  );
  console.log(`Role:     ${admin.role}`);
  console.log(`Account:  ${admin.id}`);
  if (existing && !seedConfig.rotatePassword) {
    console.log("Note: existing admin password was NOT rotated (production safe).");
    console.log("Set ADMIN_SEED_ROTATE=true to force password rotation.");
  }
  console.log("");
  console.log("Sign in:");
  console.log("  Web (Captain preview): https://commucircle.com/dashboard");
  console.log("  Route builder:         https://commucircle.com/routes/new");
  console.log("  Admin panel:           https://commucircle.com/admin");
  console.log("");
  console.log("Post-launch preview (before 14 Sep 2026 00:00 PKT): set on API server only:");
  console.log("  COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED=true");
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  process.exit(1);
});
