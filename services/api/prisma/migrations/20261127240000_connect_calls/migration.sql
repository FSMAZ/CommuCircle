-- Connect Phase 6: call sessions (LiveKit tokens issued when credentials exist)

CREATE TABLE IF NOT EXISTS "connect_calls" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "conversation_id" UUID NOT NULL,
  "created_by_account_id" UUID NOT NULL,
  "kind" TEXT NOT NULL DEFAULT 'voice',
  "status" TEXT NOT NULL DEFAULT 'ringing',
  "livekit_room" TEXT,
  "started_at" TIMESTAMP(3),
  "ended_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "connect_calls_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "connect_calls_conversation_id_created_at_idx"
  ON "connect_calls"("conversation_id", "created_at" DESC);

CREATE INDEX IF NOT EXISTS "connect_calls_status_created_at_idx"
  ON "connect_calls"("status", "created_at" DESC);

CREATE TABLE IF NOT EXISTS "connect_call_participants" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "call_id" UUID NOT NULL,
  "account_id" UUID NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'callee',
  "status" TEXT NOT NULL DEFAULT 'invited',
  "joined_at" TIMESTAMP(3),
  "left_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "connect_call_participants_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "connect_call_participants_call_id_account_id_key"
  ON "connect_call_participants"("call_id", "account_id");

CREATE INDEX IF NOT EXISTS "connect_call_participants_account_id_idx"
  ON "connect_call_participants"("account_id");

DO $$ BEGIN
  ALTER TABLE "connect_calls"
    ADD CONSTRAINT "connect_calls_conversation_id_fkey"
    FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "connect_call_participants"
    ADD CONSTRAINT "connect_call_participants_call_id_fkey"
    FOREIGN KEY ("call_id") REFERENCES "connect_calls"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
