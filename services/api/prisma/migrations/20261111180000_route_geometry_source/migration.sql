-- Additive. Existing rows stay null (saved before road routing).
ALTER TABLE "daily_routes" ADD COLUMN "geometry_source" TEXT;
ALTER TABLE "daily_routes" ADD COLUMN "geometry_data_version" TEXT;

ALTER TABLE "daily_routes" ADD CONSTRAINT "daily_routes_geometry_source_check"
  CHECK (
    "geometry_source" IS NULL
    OR "geometry_source" IN ('osrm', 'straight_line', 'no_route')
  );
