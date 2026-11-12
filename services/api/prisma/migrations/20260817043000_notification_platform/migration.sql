-- AlterTable
ALTER TABLE "profiles" ADD COLUMN "notification_categories" JSONB;

-- AlterTable
ALTER TABLE "app_notifications" ADD COLUMN "event_type" TEXT NOT NULL DEFAULT 'LEGACY';
ALTER TABLE "app_notifications" ADD COLUMN "category" TEXT NOT NULL DEFAULT 'SYSTEM';
ALTER TABLE "app_notifications" ADD COLUMN "reference_type" TEXT;
ALTER TABLE "app_notifications" ADD COLUMN "reference_id" TEXT;
ALTER TABLE "app_notifications" ADD COLUMN "priority" TEXT NOT NULL DEFAULT 'NORMAL';
ALTER TABLE "app_notifications" ADD COLUMN "delivery_status" TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE "app_notifications" ADD COLUMN "delivered_at" TIMESTAMP(3);
ALTER TABLE "app_notifications" ADD COLUMN "idempotency_key" TEXT;
ALTER TABLE "app_notifications" ADD COLUMN "metadata" JSONB;

CREATE UNIQUE INDEX "app_notifications_idempotency_key_key" ON "app_notifications"("idempotency_key");
CREATE INDEX "app_notifications_account_id_read_at_idx" ON "app_notifications"("account_id", "read_at");

-- AlterTable
ALTER TABLE "push_devices" ADD COLUMN "app_version" TEXT;
ALTER TABLE "push_devices" ADD COLUMN "last_seen_at" TIMESTAMP(3);
ALTER TABLE "push_devices" ADD COLUMN "deactivated_at" TIMESTAMP(3);

CREATE INDEX "push_devices_account_id_deactivated_at_idx" ON "push_devices"("account_id", "deactivated_at");
