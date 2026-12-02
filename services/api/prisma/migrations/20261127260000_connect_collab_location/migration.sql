-- Connect Phase 8–9: polls, tasks, live location shares (additive)

CREATE TABLE IF NOT EXISTS "connect_polls" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "conversation_id" UUID NOT NULL,
  "created_by_account_id" UUID NOT NULL,
  "message_id" UUID,
  "question" TEXT NOT NULL,
  "allow_multiple" BOOLEAN NOT NULL DEFAULT false,
  "anonymous" BOOLEAN NOT NULL DEFAULT false,
  "closes_at" TIMESTAMP(3),
  "closed_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "connect_polls_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "connect_poll_options" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "poll_id" UUID NOT NULL,
  "label" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "connect_poll_options_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "connect_poll_votes" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "poll_id" UUID NOT NULL,
  "option_id" UUID NOT NULL,
  "account_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "connect_poll_votes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "connect_poll_votes_poll_id_account_id_option_id_key"
  ON "connect_poll_votes"("poll_id", "account_id", "option_id");

CREATE TABLE IF NOT EXISTS "connect_tasks" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "conversation_id" UUID NOT NULL,
  "created_by_account_id" UUID NOT NULL,
  "assignee_account_id" UUID,
  "message_id" UUID,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "priority" TEXT NOT NULL DEFAULT 'normal',
  "status" TEXT NOT NULL DEFAULT 'pending',
  "due_at" TIMESTAMP(3),
  "completed_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "connect_tasks_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "connect_tasks_conversation_id_status_idx"
  ON "connect_tasks"("conversation_id", "status");

CREATE TABLE IF NOT EXISTS "connect_location_shares" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "conversation_id" UUID NOT NULL,
  "sharer_account_id" UUID NOT NULL,
  "message_id" UUID,
  "lat" DOUBLE PRECISION NOT NULL,
  "lng" DOUBLE PRECISION NOT NULL,
  "accuracy_m" DOUBLE PRECISION,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "stopped_at" TIMESTAMP(3),
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "connect_location_shares_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "connect_location_shares_conversation_id_expires_at_idx"
  ON "connect_location_shares"("conversation_id", "expires_at");

DO $$ BEGIN
  ALTER TABLE "connect_polls" ADD CONSTRAINT "connect_polls_conversation_id_fkey"
    FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "connect_poll_options" ADD CONSTRAINT "connect_poll_options_poll_id_fkey"
    FOREIGN KEY ("poll_id") REFERENCES "connect_polls"("id") ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "connect_poll_votes" ADD CONSTRAINT "connect_poll_votes_poll_id_fkey"
    FOREIGN KEY ("poll_id") REFERENCES "connect_polls"("id") ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "connect_poll_votes" ADD CONSTRAINT "connect_poll_votes_option_id_fkey"
    FOREIGN KEY ("option_id") REFERENCES "connect_poll_options"("id") ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "connect_tasks" ADD CONSTRAINT "connect_tasks_conversation_id_fkey"
    FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "connect_location_shares" ADD CONSTRAINT "connect_location_shares_conversation_id_fkey"
    FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
