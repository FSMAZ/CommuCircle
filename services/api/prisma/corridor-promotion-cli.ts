/**
 * Read-only corridor promotion dry-run CLI.
 * Execute requires CORRIDOR_PROMOTION_EXECUTE_ENABLED=true and --execute --confirm.
 */
import { PrismaClient } from "@prisma/client";
import { ConfigService } from "@nestjs/config";

import { CorridorPromotionService } from "../src/daily-routes/corridor-promotion.service";

const prisma = new PrismaClient();
const config = new ConfigService();

function parseArgs(argv: string[]) {
  const args = {
    dryRun: true,
    confirm: false,
    limit: 200,
    accountId: undefined as string | undefined,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--execute") args.dryRun = false;
    if (arg === "--confirm") args.confirm = true;
    if (arg === "--limit" && argv[i + 1]) {
      args.limit = Number(argv[++i]);
    }
    if (arg === "--account-id" && argv[i + 1]) {
      args.accountId = argv[++i];
    }
  }

  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const service = new CorridorPromotionService(prisma, config);

  if (args.dryRun) {
    const report = await service.dryRun({
      limit: args.limit,
      accountId: args.accountId,
    });
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  if (!args.confirm) {
    console.error("Execute requires --confirm");
    process.exit(1);
  }

  const result = await service.promoteBatch({
    limit: args.limit,
    accountId: args.accountId,
    confirm: true,
  });
  console.log(JSON.stringify(result, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
