-- Additive notes for a confirmed pin. Existing rows stay null.
ALTER TABLE "daily_routes" ADD COLUMN "home_note" TEXT;
ALTER TABLE "daily_routes" ADD COLUMN "dest_note" TEXT;
ALTER TABLE "route_stops" ADD COLUMN "note" TEXT;
