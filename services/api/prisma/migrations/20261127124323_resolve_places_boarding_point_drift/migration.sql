-- Safe additive drift: only add boarding corridor fields.
-- Intentionally does NOT drop places / route note columns so live data stays intact.
ALTER TABLE "boarding_points" ADD COLUMN IF NOT EXISTS "corridor_id" VARCHAR(64);
ALTER TABLE "boarding_points" ADD COLUMN IF NOT EXISTS "sequence" INTEGER;
