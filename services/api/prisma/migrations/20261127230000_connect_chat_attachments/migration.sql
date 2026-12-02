-- Connect Phase 5: chat attachment metadata (ciphertext blobs preferred)

CREATE TABLE IF NOT EXISTS "chat_attachments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "message_id" UUID NOT NULL,
  "conversation_id" UUID NOT NULL,
  "uploader_account_id" UUID NOT NULL,
  "storage" TEXT NOT NULL DEFAULT 'local',
  "object_key" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "byte_size" INTEGER NOT NULL,
  "content_sha256" TEXT,
  "client_encrypted" BOOLEAN NOT NULL DEFAULT false,
  "enc_scheme" TEXT,
  "original_name" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chat_attachments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "chat_attachments_conversation_id_created_at_idx"
  ON "chat_attachments"("conversation_id", "created_at" DESC);

CREATE INDEX IF NOT EXISTS "chat_attachments_message_id_idx"
  ON "chat_attachments"("message_id");

DO $$ BEGIN
  ALTER TABLE "chat_attachments"
    ADD CONSTRAINT "chat_attachments_message_id_fkey"
    FOREIGN KEY ("message_id") REFERENCES "chat_messages"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
