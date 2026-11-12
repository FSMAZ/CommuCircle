import { AccountRole, PrismaClient } from "@prisma/client";

// Guard lives in compiled TS — run via ts-node from package script.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { assertDbWipeAllowed } = require("../src/common/production-safety") as {
  assertDbWipeAllowed: () => void;
};

const prisma = new PrismaClient();

/** Delete every non-admin account (cascade clears related rows). */
async function main() {
  assertDbWipeAllowed();
  const result = await prisma.account.deleteMany({
    where: { role: { not: AccountRole.admin } },
  });
  console.log(`Deleted ${result.count} user account(s).`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
