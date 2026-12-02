-- Connect Phase 1: additive messaging columns + reactions (no drops)

ALTER TABLE "conversations" ADD COLUMN IF NOT EXISTS "kind" TEXT NOT NULL DEFAULT 'direct';
ALTER TABLE "conversations" ADD COLUMN IF NOT EXISTS "title" TEXT;
ALTER TABLE "conversations" ADD COLUMN IF NOT EXISTS "message_seq" BIGINT NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS "conversations_kind_updated_at_idx" ON "conversations"("kind", "updated_at" DESC);

ALTER TABLE "chat_messages" ADD COLUMN IF NOT EXISTS "client_message_id" TEXT;
ALTER TABLE "chat_messages" ADD COLUMN IF NOT EXISTS "type" TEXT NOT NULL DEFAULT 'text';
ALTER TABLE "chat_messages" ADD COLUMN IF NOT EXISTS "reply_to_id" UUID;
ALTER TABLE "chat_messages" ADD COLUMN IF NOT EXISTS "edited_at" TIMESTAMP(3);
ALTER TABLE "chat_messages" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP(3);
ALTER TABLE "chat_messages" ADD COLUMN IF NOT EXISTS "deleted_scope" TEXT;
ALTER TABLE "chat_messages" ADD COLUMN IF NOT EXISTS "metadata" JSONB;
ALTER TABLE "chat_messages" ADD COLUMN IF NOT EXISTS "seq" BIGINT;

CREATE UNIQUE INDEX IF NOT EXISTS "chat_messages_conversation_sender_client_uidx"
  ON "chat_messages"("conversation_id", "sender_account_id", "client_message_id")
  WHERE "client_message_id" IS NOT NULL;

CREATE INDEX IF NOT EXISTS "chat_messages_conversation_id_seq_idx"
  ON "chat_messages"("conversation_id", "seq");

DO $$ BEGIN
  ALTER TABLE "chat_messages"
    ADD CONSTRAINT "chat_messages_reply_to_id_fkey"
    FOREIGN KEY ("reply_to_id") REFERENCES "chat_messages"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "message_reactions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "message_id" UUID NOT NULL,
  "account_id" UUID NOT NULL,
  "emoji" VARCHAR(32) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "message_reactions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "message_reactions_message_id_account_id_emoji_key"
  ON "message_reactions"("message_id", "account_id", "emoji");

CREATE INDEX IF NOT EXISTS "message_reactions_message_id_idx"
  ON "message_reactions"("message_id");

DO $$ BEGIN
  ALTER TABLE "message_reactions"
    ADD CONSTRAINT "message_reactions_message_id_fkey"
    FOREIGN KEY ("message_id") REFERENCES "chat_messages"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "message_reactions"
    ADD CONSTRAINT "message_reactions_account_id_fkey"
    FOREIGN KEY ("account_id") REFERENCES "accounts"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;