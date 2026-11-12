-- Additive profile progression markers (nullable, no data backfill required).

ALTER TABLE "profiles"
    ADD COLUMN IF NOT EXISTS "identity_completed_at" TIMESTAMP(3);

ALTER TABLE "profiles"
    ADD COLUMN IF NOT EXISTS "nic_submitted_at" TIMESTAMP(3);
