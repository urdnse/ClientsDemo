-- Additive migration: Google OAuth Customer Authentication & Order Ownership Binding
-- Preserves all existing users, customers, orders, products, categories, and payments.

ALTER TABLE "User"
  ADD COLUMN "authProvider" TEXT NOT NULL DEFAULT 'LOCAL',
  ADD COLUMN "googleSub" TEXT,
  ADD COLUMN "emailVerifiedAt" TIMESTAMP(3),
  ADD COLUMN "customerId" TEXT;

ALTER TABLE "Customer"
  ADD COLUMN "googleSub" TEXT,
  ADD COLUMN "emailVerifiedAt" TIMESTAMP(3),
  ADD COLUMN "avatar" TEXT;

ALTER TABLE "Order"
  ADD COLUMN "userId" TEXT;

CREATE UNIQUE INDEX "User_googleSub_key" ON "User"("googleSub");
CREATE UNIQUE INDEX "User_customerId_key" ON "User"("customerId");
CREATE INDEX "User_googleSub_idx" ON "User"("googleSub");

CREATE UNIQUE INDEX "Customer_googleSub_key" ON "Customer"("googleSub");
CREATE INDEX "Customer_googleSub_idx" ON "Customer"("googleSub");

CREATE INDEX "Order_userId_idx" ON "Order"("userId");

ALTER TABLE "User"
  ADD CONSTRAINT "User_customerId_fkey"
  FOREIGN KEY ("customerId") REFERENCES "Customer"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Order"
  ADD CONSTRAINT "Order_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
