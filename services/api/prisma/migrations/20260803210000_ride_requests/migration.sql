-- CreateEnum
CREATE TYPE "RideRequestStatus" AS ENUM ('pending', 'accepted', 'declined', 'cancelled');

-- CreateTable
CREATE TABLE "ride_requests" (
    "id" UUID NOT NULL,
    "rider_account_id" UUID NOT NULL,
    "driver_account_id" UUID NOT NULL,
    "daily_route_id" UUID NOT NULL,
    "stop_id" UUID,
    "status" "RideRequestStatus" NOT NULL DEFAULT 'pending',
    "rider_home_address" TEXT NOT NULL,
    "rider_home_lat" DOUBLE PRECISION NOT NULL,
    "rider_home_lng" DOUBLE PRECISION NOT NULL,
    "rider_dest_address" TEXT NOT NULL,
    "rider_dest_lat" DOUBLE PRECISION NOT NULL,
    "rider_dest_lng" DOUBLE PRECISION NOT NULL,
    "walk_meters" INTEGER NOT NULL,
    "walk_minutes" INTEGER NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ride_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ride_requests_rider_account_id_status_idx" ON "ride_requests"("rider_account_id", "status");

-- CreateIndex
CREATE INDEX "ride_requests_driver_account_id_status_idx" ON "ride_requests"("driver_account_id", "status");

-- CreateIndex
CREATE INDEX "ride_requests_daily_route_id_idx" ON "ride_requests"("daily_route_id");

-- AddForeignKey
ALTER TABLE "ride_requests" ADD CONSTRAINT "ride_requests_rider_account_id_fkey" FOREIGN KEY ("rider_account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ride_requests" ADD CONSTRAINT "ride_requests_driver_account_id_fkey" FOREIGN KEY ("driver_account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ride_requests" ADD CONSTRAINT "ride_requests_daily_route_id_fkey" FOREIGN KEY ("daily_route_id") REFERENCES "daily_routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ride_requests" ADD CONSTRAINT "ride_requests_stop_id_fkey" FOREIGN KEY ("stop_id") REFERENCES "route_stops"("id") ON DELETE SET NULL ON UPDATE CASCADE;
