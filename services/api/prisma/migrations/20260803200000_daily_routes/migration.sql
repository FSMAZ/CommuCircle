-- CreateEnum
CREATE TYPE "RouteStopKind" AS ENUM ('pickup', 'dropoff');

-- CreateEnum
CREATE TYPE "ScheduleMode" AS ENUM ('weekdays', 'weekends', 'custom');

-- CreateEnum
CREATE TYPE "DailyRouteStatus" AS ENUM ('active', 'archived');

-- CreateTable
CREATE TABLE "daily_routes" (
    "id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "name" TEXT,
    "home_address" TEXT NOT NULL,
    "home_lat" DOUBLE PRECISION NOT NULL,
    "home_lng" DOUBLE PRECISION NOT NULL,
    "home_place_id" TEXT,
    "dest_address" TEXT NOT NULL,
    "dest_lat" DOUBLE PRECISION NOT NULL,
    "dest_lng" DOUBLE PRECISION NOT NULL,
    "dest_place_id" TEXT,
    "home_arrival_time" TEXT,
    "dest_arrival_time" TEXT,
    "home_radius_meters" INTEGER NOT NULL DEFAULT 200,
    "dest_radius_meters" INTEGER NOT NULL DEFAULT 200,
    "encoded_polyline" TEXT,
    "distance_meters" INTEGER,
    "duration_seconds" INTEGER,
    "seats_available" INTEGER NOT NULL,
    "schedule_mode" "ScheduleMode" NOT NULL DEFAULT 'weekdays',
    "schedule_days" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "DailyRouteStatus" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_routes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "route_stops" (
    "id" UUID NOT NULL,
    "daily_route_id" UUID NOT NULL,
    "kind" "RouteStopKind" NOT NULL,
    "sequence" INTEGER NOT NULL,
    "address" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "place_id" TEXT,
    "radius_meters" INTEGER NOT NULL DEFAULT 200,
    "arrival_time" TEXT,
    "optional" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "route_stops_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "daily_routes_account_id_status_idx" ON "daily_routes"("account_id", "status");

-- CreateIndex
CREATE INDEX "route_stops_daily_route_id_sequence_idx" ON "route_stops"("daily_route_id", "sequence");

-- AddForeignKey
ALTER TABLE "daily_routes" ADD CONSTRAINT "daily_routes_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "route_stops" ADD CONSTRAINT "route_stops_daily_route_id_fkey" FOREIGN KEY ("daily_route_id") REFERENCES "daily_routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
