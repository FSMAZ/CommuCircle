-- CreateTable
CREATE TABLE "commute_reviews" (
    "id" UUID NOT NULL,
    "author_account_id" UUID NOT NULL,
    "subject_account_id" UUID NOT NULL,
    "ride_request_id" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "body" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commute_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "commute_reviews_subject_account_id_created_at_idx" ON "commute_reviews"("subject_account_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "commute_reviews_author_account_id_idx" ON "commute_reviews"("author_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "commute_reviews_author_account_id_ride_request_id_key" ON "commute_reviews"("author_account_id", "ride_request_id");

-- AddForeignKey
ALTER TABLE "commute_reviews" ADD CONSTRAINT "commute_reviews_author_account_id_fkey" FOREIGN KEY ("author_account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commute_reviews" ADD CONSTRAINT "commute_reviews_subject_account_id_fkey" FOREIGN KEY ("subject_account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
