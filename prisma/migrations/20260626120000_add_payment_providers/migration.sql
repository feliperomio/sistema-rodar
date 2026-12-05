-- CreateEnum
CREATE TYPE "PaymentProvider" AS ENUM ('STRIPE', 'ABACATEPAY');

-- AlterTable
ALTER TABLE "Company" ADD COLUMN "abacatepayCustomerId" TEXT;

-- AlterTable
ALTER TABLE "Plan" ADD COLUMN "abacatepayProductId" TEXT;

-- AlterTable
ALTER TABLE "Subscription" ADD COLUMN "provider" "PaymentProvider",
ADD COLUMN "providerCustomerId" TEXT,
ADD COLUMN "providerSubscriptionId" TEXT,
ADD COLUMN "providerCheckoutId" TEXT,
ADD COLUMN "providerProductId" TEXT,
ADD COLUMN "providerStatus" TEXT,
ADD COLUMN "abacatepaySubscriptionId" TEXT,
ADD COLUMN "abacatepayCheckoutId" TEXT,
ADD COLUMN "abacatepayProductId" TEXT,
ADD COLUMN "lastPaymentAt" TIMESTAMP(3),
ADD COLUMN "lastWebhookAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "PaymentEvent" (
    "id" TEXT NOT NULL,
    "provider" "PaymentProvider" NOT NULL,
    "eventId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Company_abacatepayCustomerId_key" ON "Company"("abacatepayCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "Plan_abacatepayProductId_key" ON "Plan"("abacatepayProductId");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_providerSubscriptionId_key" ON "Subscription"("providerSubscriptionId");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_abacatepaySubscriptionId_key" ON "Subscription"("abacatepaySubscriptionId");

-- CreateIndex
CREATE INDEX "Subscription_provider_providerStatus_idx" ON "Subscription"("provider", "providerStatus");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentEvent_provider_eventId_key" ON "PaymentEvent"("provider", "eventId");

-- CreateIndex
CREATE INDEX "PaymentEvent_provider_type_idx" ON "PaymentEvent"("provider", "type");

-- CreateIndex
CREATE INDEX "PaymentEvent_createdAt_idx" ON "PaymentEvent"("createdAt");
