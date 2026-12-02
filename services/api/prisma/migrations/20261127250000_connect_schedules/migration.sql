-- Connect Phase 7: schedule sharing (additive)

CREATE TABLE IF NOT EXISTS "connect_schedules" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "timezone" TEXT NOT NULL DEFAULT 'Asia/Karachi',
  "kind" TEXT NOT NULL DEFAULT 'availability',
  "starts_at" TIMESTAMP(3) NOT NULL,
  "ends_at" TIMESTAMP(3) NOT NULL,
  "recurrence" TEXT,
  "location_label" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "connect_schedules_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "connect_schedules_owner_account_id_starts_at_idx"
  ON "connect_schedules"("owner_account_id", "starts_at");

CREATE TABLE IF NOT EXISTS "connect_schedule_shares" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "schedule_id" UUID NOT NULL,
  "conversation_id" UUID NOT NULL,
  "message_id" UUID,
  "shared_by_account_id" UUID NOT NULL,
  "permission" TEXT NOT NULL DEFAULT 'view',
  "response" TEXT,
  "responded_at" TIMESTAMP(3),
  "revoked_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "connect_schedule_shares_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "connect_schedule_shares_conversation_id_idx"
  ON "connect_schedule_shares"("conversation_id");

CREATE INDEX IF NOT EXISTS "connect_schedule_shares_schedule_id_idx"
  ON "connect_schedule_shares"("schedule_id");

DO $$ BEGIN
  ALTER TABLE "connect_schedules"
    ADD CONSTRAINT "connect_schedules_owner_account_id_fkey"
    FOREIGN KEY ("owner_account_id") REFERENCES "accounts"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "connect_schedule_shares"
    ADD CONSTRAINT "connect_schedule_shares_schedule_id_fkey"
    FOREIGN KEY ("schedule_id") REFERENCES "connect_schedules"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "connect_schedule_shares"
    ADD CONSTRAINT "connect_schedule_shares_conversation_id_fkey"
    FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
