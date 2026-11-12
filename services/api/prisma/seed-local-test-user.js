/**
 * Local-only test account for walking onboarding from scratch.
 *
 * Creates (or RESETS) a member whose email is already verified but whose
 * onboarding is NOT complete — so signing in drops you straight into the
 * onboarding flow (the pre-launch 3-step join while before launch date).
 *
 * Refuses to run in production. Re-running wipes + recreates the account so you
 * always get a clean onboarding.
 *
 * Usage (from services/api):
 *   node prisma/seed-local-test-user.js
 *   # custom creds:
 *   TEST_EMAIL=me@test.dev TEST_PASSWORD='Secret123!' node prisma/seed-local-test-user.js
 */
const { PrismaClient, AccountRole, OnboardingState } = require("@prisma/client");
const argon2 = require("argon2");

const EMAIL = (process.env.TEST_EMAIL || "test@commucircle.com").toLowerCase();
const PASSWORD = process.env.TEST_PASSWORD || "Test1234!";

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to seed a local test user in production.");
    process.exit(1);
  }

  const prisma = new PrismaClient();
  const passwordHash = await argon2.hash(PASSWORD);
  const now = new Date();

  // Fresh start: remove any previous copy so onboarding always runs clean.
  const existing = await prisma.account.findUnique({ where: { email: EMAIL } });
  if (existing) {
    await prisma.account.delete({ where: { id: existing.id } });
  }

  const account = await prisma.account.create({
    data: {
      email: EMAIL,
      passwordHash,
      role: AccountRole.user,
      // Email verified so we skip the email step, but onboarding is unfinished.
      emailVerifiedAt: now,
      onboardingState: OnboardingState.email_verified,
      profile: {
        create: {
          displayName: "",
          // hasVehicle null + no setupCompletedAt => onboarding not done.
          setupStep: "identity",
        },
      },
    },
  });

  console.log("--- Local test user ready (onboarding from scratch) ---");
  console.log(`Email:    ${EMAIL}`);
  console.log(`Password: ${PASSWORD}`);
  console.log(`Account:  ${account.id}`);
  console.log("");
  console.log("Sign in at http://localhost:3000/sign-in — you'll land in onboarding.");
  console.log("Re-run this script anytime to reset back to a clean onboarding.");
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  process.exit(1);
});
