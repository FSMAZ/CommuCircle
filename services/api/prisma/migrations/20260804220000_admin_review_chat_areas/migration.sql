-- CreateEnum
CREATE TYPE "AccountRole" AS ENUM ('user', 'admin');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('not_required', 'pending', 'approved', 'rejected');

-- AlterTable
ALTER TABLE "accounts" ADD COLUMN "role" "AccountRole" NOT NULL DEFAULT 'user';

-- AlterTable
ALTER TABLE "profiles"
  ADD COLUMN "review_status" "ReviewStatus" NOT NULL DEFAULT 'not_required',
  ADD COLUMN "review_note" TEXT,
  ADD COLUMN "reviewed_at" TIMESTAMP(3),
  ADD COLUMN "reviewed_by_id" UUID,
  ADD COLUMN "reported_at" TIMESTAMP(3),
  ADD COLUMN "report_note" TEXT;

-- CreateTable
CREATE TABLE "community_areas" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city_id" TEXT,
    "city_name" TEXT,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "use_count" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "community_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversations" (
    "id" UUID NOT NULL,
    "ride_request_id" UUID NOT NULL,
    "rider_account_id" UUID NOT NULL,
    "driver_account_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" UUID NOT NULL,
    "conversation_id" UUID NOT NULL,
    "sender_account_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "community_areas_slug_key" ON "community_areas"("slug");

-- CreateIndex
CREATE INDEX "community_areas_city_id_idx" ON "community_areas"("city_id");

-- CreateIndex
CREATE INDEX "community_areas_use_count_idx" ON "community_areas"("use_count" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "conversations_ride_request_id_key" ON "conversations"("ride_request_id");

-- CreateIndex
CREATE INDEX "conversations_rider_account_id_idx" ON "conversations"("rider_account_id");

-- CreateIndex
CREATE INDEX "conversations_driver_account_id_idx" ON "conversations"("driver_account_id");

-- CreateIndex
CREATE INDEX "chat_messages_conversation_id_created_at_idx" ON "chat_messages"("conversation_id", "created_at");

-- CreateIndex
CREATE INDEX "profiles_review_status_idx" ON "profiles"("review_status");

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_ride_request_id_fkey" FOREIGN KEY ("ride_request_id") REFERENCES "ride_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_rider_account_id_fkey" FOREIGN KEY ("rider_account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_driver_account_id_fkey" FOREIGN KEY ("driver_account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_sender_account_id_fkey" FOREIGN KEY ("sender_account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
