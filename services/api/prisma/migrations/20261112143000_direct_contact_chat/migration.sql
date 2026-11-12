-- Direct contact threads are conversations with no seat request.
ALTER TABLE "conversations" ALTER COLUMN "ride_request_id" DROP NOT NULL;

-- One direct thread per pair, regardless of who opened it.
CREATE UNIQUE INDEX "conversations_direct_pair_key"
ON "conversations" (
  LEAST("rider_account_id"::text, "driver_account_id"::text),
  GREATEST("rider_account_id"::text, "driver_account_id"::text)
)
WHERE "ride_request_id" IS NULL;
