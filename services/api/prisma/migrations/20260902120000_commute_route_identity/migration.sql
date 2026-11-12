-- Canonical commute route identity with server-owned role context.

CREATE TYPE "RouteOwnerRole" AS ENUM ('DRIVER', 'RIDER');

CREATE TABLE "commute_routes" (
    "id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "owner_role" "RouteOwnerRole" NOT NULL,
    "status" "DailyRouteStatus" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commute_routes_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "commute_routes_account_id_owner_role_status_idx"
    ON "commute_routes"("account_id", "owner_role", "status");
CREATE INDEX "commute_routes_owner_role_status_idx"
    ON "commute_routes"("owner_role", "status");

ALTER TABLE "commute_routes"
    ADD CONSTRAINT "commute_routes_account_id_fkey"
    FOREIGN KEY ("account_id") REFERENCES "accounts"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill driver daily routes.
ALTER TABLE "daily_routes" ADD COLUMN "commute_route_id" UUID;

INSERT INTO "commute_routes" ("id", "account_id", "owner_role", "status", "created_at", "updated_at")
SELECT
    gen_random_uuid(),
    dr."account_id",
    'DRIVER'::"RouteOwnerRole",
    dr."status",
    dr."created_at",
    dr."updated_at"
FROM "daily_routes" dr;

UPDATE "daily_routes" dr
SET "commute_route_id" = cr."id"
FROM "commute_routes" cr
WHERE cr."account_id" = dr."account_id"
  AND cr."owner_role" = 'DRIVER'
  AND cr."created_at" = dr."created_at"
  AND dr."commute_route_id" IS NULL;

-- Handle any rows missed by timestamp pairing (defensive one-to-one assignment).
DO $$
DECLARE
    route_row RECORD;
    new_id UUID;
BEGIN
    FOR route_row IN
        SELECT dr."id", dr."account_id", dr."status", dr."created_at", dr."updated_at"
        FROM "daily_routes" dr
        WHERE dr."commute_route_id" IS NULL
    LOOP
        new_id := gen_random_uuid();
        INSERT INTO "commute_routes" ("id", "account_id", "owner_role", "status", "created_at", "updated_at")
        VALUES (new_id, route_row."account_id", 'DRIVER', route_row."status", route_row."created_at", route_row."updated_at");
        UPDATE "daily_routes" SET "commute_route_id" = new_id WHERE "id" = route_row."id";
    END LOOP;
END $$;

ALTER TABLE "daily_routes" ALTER COLUMN "commute_route_id" SET NOT NULL;
CREATE UNIQUE INDEX "daily_routes_commute_route_id_key" ON "daily_routes"("commute_route_id");
ALTER TABLE "daily_routes"
    ADD CONSTRAINT "daily_routes_commute_route_id_fkey"
    FOREIGN KEY ("commute_route_id") REFERENCES "commute_routes"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill rider saved routes.
ALTER TABLE "rider_saved_routes" ADD COLUMN "commute_route_id" UUID;

DO $$
DECLARE
    saved_row RECORD;
    new_id UUID;
BEGIN
    FOR saved_row IN
        SELECT rsr."id", rsr."account_id", rsr."created_at", rsr."updated_at"
        FROM "rider_saved_routes" rsr
        WHERE rsr."commute_route_id" IS NULL
    LOOP
        new_id := gen_random_uuid();
        INSERT INTO "commute_routes" ("id", "account_id", "owner_role", "status", "created_at", "updated_at")
        VALUES (new_id, saved_row."account_id", 'RIDER', 'active', saved_row."created_at", saved_row."updated_at");
        UPDATE "rider_saved_routes" SET "commute_route_id" = new_id WHERE "id" = saved_row."id";
    END LOOP;
END $$;

ALTER TABLE "rider_saved_routes" ALTER COLUMN "commute_route_id" SET NOT NULL;
CREATE UNIQUE INDEX "rider_saved_routes_commute_route_id_key" ON "rider_saved_routes"("commute_route_id");
ALTER TABLE "rider_saved_routes"
    ADD CONSTRAINT "rider_saved_routes_commute_route_id_fkey"
    FOREIGN KEY ("commute_route_id") REFERENCES "commute_routes"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
