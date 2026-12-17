-- A Captain can run the same route several times a day (one open trip at a time,
-- enforced in the API). Replace the one-trip-per-route-per-day unique index.
DROP INDEX IF EXISTS "commute_trips_account_id_daily_route_id_service_date_key";
CREATE INDEX IF NOT EXISTS "commute_trips_account_id_daily_route_id_service_date_idx" ON "commute_trips"("account_id", "daily_route_id", "service_date");
