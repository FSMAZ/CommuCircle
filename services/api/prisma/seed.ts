import { AccountRole, OnboardingState, PrismaClient } from "@prisma/client";
import * as argon2 from "argon2";

const prisma = new PrismaClient();

async function main() {
  const email = (
    process.env.ADMIN_EMAIL ?? "admin@commucircle.local"
  ).toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "CommuAdmin!2026";
  const passwordHash = await argon2.hash(password);

  const admin = await prisma.account.upsert({
    where: { email },
    update: {
      role: AccountRole.admin,
      passwordHash,
      emailVerifiedAt: new Date(),
      onboardingState: OnboardingState.completed,
    },
    create: {
      email,
      passwordHash,
      role: AccountRole.admin,
      emailVerifiedAt: new Date(),
      onboardingState: OnboardingState.completed,
      profile: {
        create: {
          displayName: "CommuCircle Admin",
          setupCompletedAt: new Date(),
          detailsSetupCompletedAt: new Date(),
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
        setupCompletedAt: new Date(),
        detailsSetupCompletedAt: new Date(),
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

  console.log(`Admin ready: ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
