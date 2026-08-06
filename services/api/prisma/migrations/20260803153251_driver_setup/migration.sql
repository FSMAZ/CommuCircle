-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "driver_setup_completed_at" TIMESTAMP(3),
ADD COLUMN     "driver_setup_step" TEXT;
