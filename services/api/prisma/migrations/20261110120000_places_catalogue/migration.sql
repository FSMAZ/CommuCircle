-- M3: predefined locations catalogue (additive only; no existing table is touched).

-- Trigram fuzzy search. Trusted extension (PostgreSQL 13+): the database owner
-- can create it without superuser. IF NOT EXISTS keeps re-runs safe.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateEnum
CREATE TYPE "PlaceCategory" AS ENUM ('university', 'college_school', 'hospital', 'shopping_mall', 'business_district', 'residential_area', 'airport', 'railway_station', 'bus_terminal', 'landmark', 'other');

-- CreateEnum
CREATE TYPE "PlaceVerification" AS ENUM ('candidate', 'desk_verified', 'field_verified', 'rejected');

-- CreateTable
CREATE TABLE "places" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "name_ur" TEXT,
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "search_keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "search_text" TEXT NOT NULL,
    "category" "PlaceCategory" NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "pickup_lat" DOUBLE PRECISION,
    "pickup_lng" DOUBLE PRECISION,
    "pickup_note" TEXT,
    "city_id" TEXT NOT NULL,
    "area" TEXT,
    "address" TEXT,
    "description" TEXT,
    "verification" "PlaceVerification" NOT NULL DEFAULT 'candidate',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "popularity" INTEGER NOT NULL DEFAULT 0,
    "source" TEXT NOT NULL,
    "source_license" TEXT NOT NULL,
    "osm_id" TEXT,
    "wikidata_id" TEXT,
    "verified_at" TIMESTAMP(3),
    "verification_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "places_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "places_slug_key" ON "places"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "places_osm_id_key" ON "places"("osm_id");

-- CreateIndex
CREATE UNIQUE INDEX "places_wikidata_id_key" ON "places"("wikidata_id");

-- CreateIndex
CREATE INDEX "places_city_id_is_active_verification_idx" ON "places"("city_id", "is_active", "verification");

-- CreateIndex
CREATE INDEX "places_category_idx" ON "places"("category");

-- CreateIndex
CREATE INDEX "places_popularity_idx" ON "places"("popularity" DESC);

-- CreateIndex
CREATE INDEX "places_lat_lng_idx" ON "places"("lat", "lng");

-- CreateIndex
CREATE INDEX "places_search_text_trgm_idx" ON "places" USING GIN ("search_text" gin_trgm_ops);


-- Data integrity (not expressible in Prisma schema; Prisma does not drop CHECKs).
ALTER TABLE "places"
  ADD CONSTRAINT "places_lat_range_chk" CHECK ("lat" BETWEEN -90 AND 90),
  ADD CONSTRAINT "places_lng_range_chk" CHECK ("lng" BETWEEN -180 AND 180),
  ADD CONSTRAINT "places_pickup_lat_range_chk" CHECK ("pickup_lat" IS NULL OR "pickup_lat" BETWEEN -90 AND 90),
  ADD CONSTRAINT "places_pickup_lng_range_chk" CHECK ("pickup_lng" IS NULL OR "pickup_lng" BETWEEN -180 AND 180),
  ADD CONSTRAINT "places_pickup_pair_chk" CHECK (("pickup_lat" IS NULL) = ("pickup_lng" IS NULL)),
  ADD CONSTRAINT "places_slug_format_chk" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ADD CONSTRAINT "places_popularity_nonneg_chk" CHECK ("popularity" >= 0);
