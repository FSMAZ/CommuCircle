import { AccountRole, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/** Delete every non-admin account (cascade clears related rows). */
async function main() {
  const result = await prisma.account.deleteMany({
    where: { role: { not: AccountRole.admin } },
  });
  console.log(`Deleted ${result.count} user account(s).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
