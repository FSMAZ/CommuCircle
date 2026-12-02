-- Connect Phase 4: E2EE device public identity store (no private keys)

CREATE TABLE IF NOT EXISTS "connect_crypto_devices" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "account_id" UUID NOT NULL,
  "device_id" TEXT NOT NULL,
  "label" TEXT,
  "identity_key_pub" TEXT NOT NULL,
  "signed_prekey_pub" TEXT NOT NULL,
  "signed_prekey_id" INTEGER NOT NULL,
  "signed_prekey_sig" TEXT NOT NULL,
  "one_time_prekey_count" INTEGER NOT NULL DEFAULT 0,
  "one_time_prekeys" JSONB,
  "verified_at" TIMESTAMP(3),
  "revoked_at" TIMESTAMP(3),
  "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "connect_crypto_devices_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "connect_crypto_devices_account_id_device_id_key"
  ON "connect_crypto_devices"("account_id", "device_id");

CREATE INDEX IF NOT EXISTS "connect_crypto_devices_account_id_revoked_at_idx"
  ON "connect_crypto_devices"("account_id", "revoked_at");

DO $$ BEGIN
  ALTER TABLE "connect_crypto_devices"
    ADD CONSTRAINT "connect_crypto_devices_account_id_fkey"
    FOREIGN KEY ("account_id") REFERENCES "accounts"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
