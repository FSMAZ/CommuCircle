-- AlterTable
ALTER TABLE "conversations" ADD COLUMN "rider_last_read_at" TIMESTAMP(3);
ALTER TABLE "conversations" ADD COLUMN "driver_last_read_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "commute_trips" ADD COLUMN "live_lat" DOUBLE PRECISION;
ALTER TABLE "commute_trips" ADD COLUMN "live_lng" DOUBLE PRECISION;
ALTER TABLE "commute_trips" ADD COLUMN "live_heading" DOUBLE PRECISION;
ALTER TABLE "commute_trips" ADD COLUMN "live_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "account_blocks" (
    "id" UUID NOT NULL,
    "blocker_account_id" UUID NOT NULL,
    "blocked_account_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "account_blocks_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "account_blocks_blocker_account_id_blocked_account_id_key" ON "account_blocks"("blocker_account_id", "blocked_account_id");
CREATE INDEX "account_blocks_blocked_account_id_idx" ON "account_blocks"("blocked_account_id");

ALTER TABLE "account_blocks" ADD CONSTRAINT "account_blocks_blocker_account_id_fkey" FOREIGN KEY ("blocker_account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "account_blocks" ADD CONSTRAINT "account_blocks_blocked_account_id_fkey" FOREIGN KEY ("blocked_account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "push_devices" (
    "id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "push_devices_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "push_devices_token_key" ON "push_devices"("token");
CREATE INDEX "push_devices_account_id_idx" ON "push_devices"("account_id");

ALTER TABLE "push_devices" ADD CONSTRAINT "push_devices_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "reward_accounts" (
    "account_id" UUID NOT NULL,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reward_accounts_pkey" PRIMARY KEY ("account_id")
);

ALTER TABLE "reward_accounts" ADD CONSTRAINT "reward_accounts_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "reward_ledger" (
    "id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "delta" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reward_ledger_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "reward_ledger_idempotency_key_key" ON "reward_ledger"("idempotency_key");
CREATE INDEX "reward_ledger_account_id_created_at_idx" ON "reward_ledger"("account_id", "created_at" DESC);

ALTER TABLE "reward_ledger" ADD CONSTRAINT "reward_ledger_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "reward_accounts"("account_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "referral_codes" (
    "account_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "referral_codes_pkey" PRIMARY KEY ("account_id")
);

CREATE UNIQUE INDEX "referral_codes_code_key" ON "referral_codes"("code");

ALTER TABLE "referral_codes" ADD CONSTRAINT "referral_codes_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "referral_attributions" (
    "id" UUID NOT NULL,
    "referrer_account_id" UUID NOT NULL,
    "referred_account_id" UUID NOT NULL,
    "qualified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "referral_attributions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "referral_attributions_referred_account_id_key" ON "referral_attributions"("referred_account_id");
CREATE INDEX "referral_attributions_referrer_account_id_idx" ON "referral_attributions"("referrer_account_id");

ALTER TABLE "referral_attributions" ADD CONSTRAINT "referral_attributions_referrer_account_id_fkey" FOREIGN KEY ("referrer_account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "referral_attributions" ADD CONSTRAINT "referral_attributions_referred_account_id_fkey" FOREIGN KEY ("referred_account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "feature_entitlements" (
    "id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "feature_id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "granted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3),

    CONSTRAINT "feature_entitlements_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "feature_entitlements_account_id_feature_id_key" ON "feature_entitlements"("account_id", "feature_id");
CREATE INDEX "feature_entitlements_account_id_idx" ON "feature_entitlements"("account_id");

ALTER TABLE "feature_entitlements" ADD CONSTRAINT "feature_entitlements_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
