-- CreateTable
CREATE TABLE "boarding_points" (
    "id" VARCHAR(128) NOT NULL,
    "city_id" VARCHAR(64) NOT NULL,
    "name" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "district" VARCHAR(128),
    "precise" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "boarding_points_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "boarding_points_city_id_lat_lng_idx" ON "boarding_points"("city_id", "lat", "lng");
CREATE INDEX "boarding_points_city_id_active_idx" ON "boarding_points"("city_id", "active");
