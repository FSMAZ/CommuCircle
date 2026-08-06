-- CreateEnum
CREATE TYPE "CommuteTripStatus" AS ENUM ('active', 'paused', 'finished');

-- CreateTable
CREATE TABLE "commute_trips" (
    "id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "daily_route_id" UUID NOT NULL,
    "service_date" TEXT NOT NULL,
    "status" "CommuteTripStatus" NOT NULL DEFAULT 'active',
    "started_at" TIMESTAMP(3) NOT NULL,
    "paused_at" TIMESTAMP(3),
    "finished_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commute_trips_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "commute_trips_account_id_service_date_idx" ON "commute_trips"("account_id", "service_date");

-- CreateIndex
CREATE INDEX "commute_trips_account_id_status_idx" ON "commute_trips"("account_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "commute_trips_account_id_daily_route_id_service_date_key" ON "commute_trips"("account_id", "daily_route_id", "service_date");

-- AddForeignKey
ALTER TABLE "commute_trips" ADD CONSTRAINT "commute_trips_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commute_trips" ADD CONSTRAINT "commute_trips_daily_route_id_fkey" FOREIGN KEY ("daily_route_id") REFERENCES "daily_routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
