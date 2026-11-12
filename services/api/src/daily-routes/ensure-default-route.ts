import type { Profile, PrismaClient } from "@prisma/client";
import { ConfigService } from "@nestjs/config";

import { PrismaService } from "../prisma/prisma.service";
import { CorridorPromotionService } from "./corridor-promotion.service";

function promotionService(prisma: PrismaClient) {
  const config = new ConfigService();
  return new CorridorPromotionService(prisma as PrismaService, config);
}

/**
 * Idempotent corridor promotion for a single account (setup flows).
 * Delegates to the shared Phase 7 promotion service.
 */
export async function ensureDefaultDailyRoute(
  prisma: PrismaClient,
  accountId: string,
  profile: Profile,
) {
  return promotionService(prisma).ensurePromotedRoute(accountId, profile);
}

/**
 * @deprecated Discovery no longer auto-backfills. Use admin corridor promotion execute.
 */
export async function backfillDriverRoutes(_prisma: PrismaClient, _limit = 50) {
  return 0;
}
