-- AlterTable
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "rider_setup_step" TEXT;
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "rider_setup_completed_at" TIMESTAMP(3);
