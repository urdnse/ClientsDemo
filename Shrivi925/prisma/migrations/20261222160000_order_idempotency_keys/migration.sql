-- Additive migration: Durable cross-instance checkout idempotency keys
-- Safe for existing production data: creates a new table and indexes only.

CREATE TABLE "OrderIdempotencyKey" (
    "id" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrderIdempotencyKey_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "OrderIdempotencyKey_keyHash_key" ON "OrderIdempotencyKey"("keyHash");
CREATE INDEX "OrderIdempotencyKey_expiresAt_idx" ON "OrderIdempotencyKey"("expiresAt");
CREATE INDEX "OrderIdempotencyKey_orderId_idx" ON "OrderIdempotencyKey"("orderId");
