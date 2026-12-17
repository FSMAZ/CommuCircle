-- Coarse geographic index so ride search reads only routes near the rider.
ALTER TABLE "daily_routes" ADD COLUMN "cells_indexed_at" TIMESTAMP(3);

CREATE TABLE "route_cells" (
    "daily_route_id" UUID NOT NULL,
    "cell" TEXT NOT NULL,
    CONSTRAINT "route_cells_pkey" PRIMARY KEY ("daily_route_id", "cell")
);

CREATE INDEX "route_cells_cell_idx" ON "route_cells"("cell");

ALTER TABLE "route_cells" ADD CONSTRAINT "route_cells_daily_route_id_fkey"
    FOREIGN KEY ("daily_route_id") REFERENCES "daily_routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Routes whose cells are missing or older than the route: small, so the indexer finds them fast.
CREATE INDEX "daily_routes_cells_stale_idx" ON "daily_routes"("id")
    WHERE "cells_indexed_at" IS DISTINCT FROM "updated_at";

-- Active routes with seats, for the candidate join.
CREATE INDEX "daily_routes_status_seats_available_idx" ON "daily_routes"("status", "seats_available");
