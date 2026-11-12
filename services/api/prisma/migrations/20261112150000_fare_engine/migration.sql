-- CreateEnum
CREATE TYPE "FuelKind" AS ENUM ('petrol', 'diesel', 'cng', 'electric');

-- CreateEnum
CREATE TYPE "FareOfferStatus" AS ENUM ('pending', 'accepted', 'rejected', 'expired', 'cancelled');

-- CreateTable
CREATE TABLE "fuel_prices" (
    "id" UUID NOT NULL,
    "fuel_kind" "FuelKind" NOT NULL,
    "price_pkr" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "region" TEXT,
    "effective_at" TIMESTAMP(3) NOT NULL,
    "verified_at" TIMESTAMP(3) NOT NULL,
    "created_by_account_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fuel_prices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_pricing_profiles" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "fuel_kind" "FuelKind" NOT NULL,
    "km_per_unit" DOUBLE PRECISION NOT NULL,
    "maintenance_pkr_per_km" DOUBLE PRECISION NOT NULL,
    "depreciation_pkr_per_km" DOUBLE PRECISION NOT NULL,
    "driver_time_pkr_per_minute" DOUBLE PRECISION NOT NULL,
    "base_fare_pkr" DOUBLE PRECISION NOT NULL,
    "minimum_fare_pkr" DOUBLE PRECISION NOT NULL,
    "minimum_driver_earning_pkr" DOUBLE PRECISION NOT NULL,
    "seats" INTEGER NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "vehicle_pricing_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pricing_policies" (
    "id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "commission_rate" DOUBLE PRECISION NOT NULL,
    "round_to_pkr" INTEGER NOT NULL,
    "min_fare_pkr" DOUBLE PRECISION NOT NULL,
    "max_fare_pkr" DOUBLE PRECISION NOT NULL,
    "max_pickup_km" DOUBLE PRECISION NOT NULL,
    "demand_enabled" BOOLEAN NOT NULL DEFAULT false,
    "demand_min" DOUBLE PRECISION NOT NULL,
    "demand_max" DOUBLE PRECISION NOT NULL,
    "stale_fuel_hours" INTEGER NOT NULL,
    "offer_ttl_minutes" INTEGER NOT NULL,
    "pickup_bands" JSONB NOT NULL,
    "strategies" JSONB NOT NULL,
    "published_at" TIMESTAMP(3) NOT NULL,
    "published_by_account_id" UUID,
    CONSTRAINT "pricing_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fare_calculations" (
    "id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "policy_version" INTEGER NOT NULL,
    "vehicle_code" TEXT NOT NULL,
    "vehicle_version" INTEGER NOT NULL,
    "fuel_kind" "FuelKind" NOT NULL,
    "fuel_price_pkr" DOUBLE PRECISION NOT NULL,
    "fuel_unit" TEXT NOT NULL,
    "fuel_source" TEXT NOT NULL,
    "fuel_effective_at" TIMESTAMP(3) NOT NULL,
    "fuel_stale" BOOLEAN NOT NULL,
    "distance_quality" TEXT NOT NULL,
    "traffic" TEXT NOT NULL,
    "pickup_km" DOUBLE PRECISION NOT NULL,
    "pickup_minutes" DOUBLE PRECISION NOT NULL,
    "trip_km" DOUBLE PRECISION NOT NULL,
    "trip_minutes" DOUBLE PRECISION NOT NULL,
    "demand_multiplier" DOUBLE PRECISION NOT NULL,
    "demand_applied" BOOLEAN NOT NULL,
    "tolls_pkr" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "eligible" BOOLEAN NOT NULL,
    "breakdown" JSONB NOT NULL,
    "options" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fare_calculations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ride_fare_offers" (
    "id" UUID NOT NULL,
    "calculation_id" UUID NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "rider_account_id" UUID NOT NULL,
    "driver_account_id" UUID NOT NULL,
    "ride_request_id" UUID,
    "status" "FareOfferStatus" NOT NULL DEFAULT 'pending',
    "strategy" TEXT,
    "custom" BOOLEAN NOT NULL DEFAULT false,
    "submitted_pkr" DOUBLE PRECISION NOT NULL,
    "suggested_pkr" DOUBLE PRECISION,
    "driver_net_pkr" DOUBLE PRECISION NOT NULL,
    "platform_fee_pkr" DOUBLE PRECISION NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "accepted_at" TIMESTAMP(3),
    "rejected_at" TIMESTAMP(3),
    "locked_fare_pkr" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ride_fare_offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pricing_audit_logs" (
    "id" UUID NOT NULL,
    "actor_account_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "detail" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pricing_audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "vehicle_pricing_profiles_code_key" ON "vehicle_pricing_profiles"("code");
CREATE UNIQUE INDEX "pricing_policies_version_key" ON "pricing_policies"("version");
CREATE INDEX "pricing_policies_active_idx" ON "pricing_policies"("active");
CREATE INDEX "fuel_prices_fuel_kind_effective_at_idx" ON "fuel_prices"("fuel_kind", "effective_at");
CREATE INDEX "fare_calculations_account_id_created_at_idx" ON "fare_calculations"("account_id", "created_at");
CREATE UNIQUE INDEX "ride_fare_offers_idempotency_key_key" ON "ride_fare_offers"("idempotency_key");
CREATE INDEX "ride_fare_offers_rider_account_id_status_idx" ON "ride_fare_offers"("rider_account_id", "status");
CREATE INDEX "ride_fare_offers_driver_account_id_status_idx" ON "ride_fare_offers"("driver_account_id", "status");
CREATE INDEX "pricing_audit_logs_entity_created_at_idx" ON "pricing_audit_logs"("entity", "created_at");

ALTER TABLE "ride_fare_offers" ADD CONSTRAINT "ride_fare_offers_calculation_id_fkey" FOREIGN KEY ("calculation_id") REFERENCES "fare_calculations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Initial admin-verified prices. Not a live pump feed.
INSERT INTO "fuel_prices" ("id", "fuel_kind", "price_pkr", "unit", "source", "region", "effective_at", "verified_at", "created_at") VALUES
('a1000000-0000-4000-8000-000000000001', 'petrol', 268.68, 'litre', 'admin-verified', 'Pakistan', '2026-11-01 00:00:00', '2026-11-01 00:00:00', '2026-11-01 00:00:00'),
('a1000000-0000-4000-8000-000000000002', 'diesel', 276.5, 'litre', 'admin-verified', 'Pakistan', '2026-11-01 00:00:00', '2026-11-01 00:00:00', '2026-11-01 00:00:00'),
('a1000000-0000-4000-8000-000000000003', 'cng', 190, 'kg', 'admin-verified', 'Pakistan', '2026-11-01 00:00:00', '2026-11-01 00:00:00', '2026-11-01 00:00:00'),
('a1000000-0000-4000-8000-000000000004', 'electric', 60, 'kWh', 'admin-verified', 'Pakistan', '2026-11-01 00:00:00', '2026-11-01 00:00:00', '2026-11-01 00:00:00');

INSERT INTO "vehicle_pricing_profiles" (
  "id", "code", "label", "fuel_kind", "km_per_unit", "maintenance_pkr_per_km", "depreciation_pkr_per_km",
  "driver_time_pkr_per_minute", "base_fare_pkr", "minimum_fare_pkr", "minimum_driver_earning_pkr",
  "seats", "enabled", "version", "created_at", "updated_at"
) VALUES
('b1000000-0000-4000-8000-000000000001', 'motorcycle', 'Motorcycle', 'petrol', 40, 1.2, 0.8, 2.5, 40, 80, 50, 1, true, 1, '2026-11-01 00:00:00', '2026-11-01 00:00:00'),
('b1000000-0000-4000-8000-000000000002', 'rickshaw', 'Standard Rickshaw', 'petrol', 25, 1.8, 1.2, 3, 60, 100, 80, 3, true, 1, '2026-11-01 00:00:00', '2026-11-01 00:00:00'),
('b1000000-0000-4000-8000-000000000003', 'bike_rickshaw', 'Bike Rickshaw', 'petrol', 35, 1.4, 0.9, 2.5, 50, 80, 60, 2, true, 1, '2026-11-01 00:00:00', '2026-11-01 00:00:00'),
('b1000000-0000-4000-8000-000000000004', 'standard_car', 'Standard Car', 'petrol', 12, 3.5, 2.5, 4, 80, 150, 120, 3, true, 1, '2026-11-01 00:00:00', '2026-11-01 00:00:00'),
('b1000000-0000-4000-8000-000000000005', 'economy_car', 'Economy Car', 'petrol', 14, 2.8, 1.8, 3.5, 70, 120, 100, 3, true, 1, '2026-11-01 00:00:00', '2026-11-01 00:00:00'),
('b1000000-0000-4000-8000-000000000006', 'premium_car', 'Premium Car', 'petrol', 9, 6, 5, 6, 150, 300, 200, 3, true, 1, '2026-11-01 00:00:00', '2026-11-01 00:00:00'),
('b1000000-0000-4000-8000-000000000007', 'electric', 'Electric Vehicle', 'electric', 7, 1.5, 3, 4, 80, 150, 120, 3, true, 1, '2026-11-01 00:00:00', '2026-11-01 00:00:00');

INSERT INTO "pricing_policies" (
  "id", "version", "active", "commission_rate", "round_to_pkr", "min_fare_pkr", "max_fare_pkr",
  "max_pickup_km", "demand_enabled", "demand_min", "demand_max", "stale_fuel_hours", "offer_ttl_minutes",
  "pickup_bands", "strategies", "published_at"
) VALUES (
  'c1000000-0000-4000-8000-000000000001',
  1,
  true,
  0.10,
  5,
  50,
  8000,
  15,
  false,
  0.85,
  1.60,
  720,
  15,
  '[{"maxKm":2,"factor":0.35,"label":"nearby","eligible":true},{"maxKm":5,"factor":0.5,"label":"short","eligible":true},{"maxKm":10,"factor":0.65,"label":"medium","eligible":true},{"maxKm":15,"factor":0.8,"label":"long","eligible":true},{"maxKm":null,"factor":0.85,"label":"distant","eligible":false}]'::jsonb,
  '[{"code":"competitive","label":"Competitive","netMultiple":1.05},{"code":"balanced","label":"Balanced","netMultiple":1.18},{"code":"fair","label":"Fair earnings","netMultiple":1.32},{"code":"priority","label":"Priority","netMultiple":1.5},{"code":"premium","label":"Premium","netMultiple":1.7}]'::jsonb,
  '2026-11-01 00:00:00'
);
