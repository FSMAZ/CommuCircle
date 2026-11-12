-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "PaymentMethod" AS ENUM ('cash', 'easypaisa', 'jazzcash');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- AlterEnum ScheduleMode → daily
DO $$ BEGIN
  ALTER TYPE "ScheduleMode" ADD VALUE 'daily';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "payment_prefs" JSONB;

ALTER TABLE "ride_requests" ADD COLUMN IF NOT EXISTS "payment_method" "PaymentMethod" NOT NULL DEFAULT 'cash';
ALTER TABLE "ride_requests" ADD COLUMN IF NOT EXISTS "payment_account" TEXT;
