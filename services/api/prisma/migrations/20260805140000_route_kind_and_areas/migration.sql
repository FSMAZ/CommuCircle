-- CreateEnum
CREATE TYPE "RouteKind" AS ENUM ('fixed', 'custom');

-- AlterTable
ALTER TABLE "daily_routes" ADD COLUMN "route_kind" "RouteKind" NOT NULL DEFAULT 'fixed';
