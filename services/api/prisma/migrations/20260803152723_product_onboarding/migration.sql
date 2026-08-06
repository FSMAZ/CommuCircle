-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "avatar_url" TEXT,
ADD COLUMN     "commute_prefs" JSONB,
ADD COLUMN     "driver_data" JSONB,
ADD COLUMN     "has_vehicle" BOOLEAN,
ADD COLUMN     "home_area" TEXT,
ADD COLUMN     "notifications_enabled" BOOLEAN,
ADD COLUMN     "persona" TEXT,
ADD COLUMN     "rider_data" JSONB,
ADD COLUMN     "setup_completed_at" TIMESTAMP(3),
ADD COLUMN     "setup_step" TEXT,
ADD COLUMN     "work_area" TEXT;
