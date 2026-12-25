-- CreateEnum
CREATE TYPE "PaymentProvider" AS ENUM ('PAYSTACK', 'BACHS', 'BANK_TRANSFER');

-- CreateEnum
CREATE TYPE "PaymentEnvironment" AS ENUM ('SANDBOX', 'LIVE');

-- CreateEnum
CREATE TYPE "DonationMethod" AS ENUM ('NGN_CARD', 'USD_CARD', 'BANK_TRANSFER');

-- CreateEnum
CREATE TYPE "PaymentAttemptStatus" AS ENUM ('CREATED', 'CHECKOUT_OPEN', 'SUCCEEDED', 'FAILED', 'EXPIRED', 'REVIEW_REQUIRED', 'CREATION_FAILED');

-- CreateEnum
CREATE TYPE "TransferNotificationStatus" AS ENUM ('UNVERIFIED', 'MATCHED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ReceiptStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'SKIPPED');

-- AlterTable
ALTER TABLE "Donation" ADD COLUMN     "amountMinor" BIGINT,
ADD COLUMN     "confirmedAt" TIMESTAMP(3),
ADD COLUMN     "method" "DonationMethod",
ADD COLUMN     "provider" "PaymentProvider" NOT NULL DEFAULT 'PAYSTACK',
ADD COLUMN     "receiptRequested" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "PaymentAttempt" (
    "id" TEXT NOT NULL,
    "donationId" TEXT NOT NULL,
    "provider" "PaymentProvider" NOT NULL,
    "environment" "PaymentEnvironment" NOT NULL,
    "reference" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "method" "DonationMethod" NOT NULL,
    "expectedAmountMinor" BIGINT NOT NULL,
    "currency" TEXT NOT NULL,
    "status" "PaymentAttemptStatus" NOT NULL DEFAULT 'CREATED',
    "statusTokenHash" TEXT NOT NULL,
    "providerCheckoutId" TEXT,
    "checkoutUrl" TEXT,
    "checkoutExpiresAt" TIMESTAMP(3),
    "providerPaymentId" TEXT,
    "receivedAmountMinor" BIGINT,
    "receivedCurrency" TEXT,
    "feeAmountMinor" BIGINT,
    "feeCurrency" TEXT,
    "settlementAmountMinor" BIGINT,
    "settlementCurrency" TEXT,
    "reviewReason" TEXT,
    "lastProviderStatus" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebhookEvent" (
    "id" TEXT NOT NULL,
    "provider" "PaymentProvider" NOT NULL,
    "environment" "PaymentEnvironment" NOT NULL,
    "eventId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "summary" JSONB NOT NULL,
    "outcome" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransferNotification" (
    "id" TEXT NOT NULL,
    "donationId" TEXT,
    "amountMinor" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "transferDate" TIMESTAMP(3) NOT NULL,
    "senderName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" "TransferNotificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "reviewNote" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransferNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ManualTransferConfirmation" (
    "id" TEXT NOT NULL,
    "donationId" TEXT NOT NULL,
    "notificationId" TEXT,
    "bankTransactionRef" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "confirmedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ManualTransferConfirmation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReceiptDelivery" (
    "id" TEXT NOT NULL,
    "donationId" TEXT NOT NULL,
    "paymentKey" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" "ReceiptStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReceiptDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminAuditEvent" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAttempt_reference_key" ON "PaymentAttempt"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAttempt_idempotencyKey_key" ON "PaymentAttempt"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAttempt_statusTokenHash_key" ON "PaymentAttempt"("statusTokenHash");

-- CreateIndex
CREATE INDEX "PaymentAttempt_donationId_idx" ON "PaymentAttempt"("donationId");

-- CreateIndex
CREATE INDEX "PaymentAttempt_status_createdAt_idx" ON "PaymentAttempt"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAttempt_provider_environment_providerCheckoutId_key" ON "PaymentAttempt"("provider", "environment", "providerCheckoutId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAttempt_provider_environment_providerPaymentId_key" ON "PaymentAttempt"("provider", "environment", "providerPaymentId");

-- CreateIndex
CREATE INDEX "WebhookEvent_type_receivedAt_idx" ON "WebhookEvent"("type", "receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "WebhookEvent_provider_environment_eventId_key" ON "WebhookEvent"("provider", "environment", "eventId");

-- CreateIndex
CREATE INDEX "TransferNotification_status_createdAt_idx" ON "TransferNotification"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ManualTransferConfirmation_donationId_key" ON "ManualTransferConfirmation"("donationId");

-- CreateIndex
CREATE UNIQUE INDEX "ManualTransferConfirmation_notificationId_key" ON "ManualTransferConfirmation"("notificationId");

-- CreateIndex
CREATE UNIQUE INDEX "ManualTransferConfirmation_bankTransactionRef_key" ON "ManualTransferConfirmation"("bankTransactionRef");

-- CreateIndex
CREATE UNIQUE INDEX "ReceiptDelivery_paymentKey_key" ON "ReceiptDelivery"("paymentKey");

-- CreateIndex
CREATE INDEX "ReceiptDelivery_status_createdAt_idx" ON "ReceiptDelivery"("status", "createdAt");

-- CreateIndex
CREATE INDEX "AdminAuditEvent_targetType_targetId_idx" ON "AdminAuditEvent"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "AdminAuditEvent_actorId_createdAt_idx" ON "AdminAuditEvent"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "Donation_provider_status_idx" ON "Donation"("provider", "status");

-- AddForeignKey
ALTER TABLE "PaymentAttempt" ADD CONSTRAINT "PaymentAttempt_donationId_fkey" FOREIGN KEY ("donationId") REFERENCES "Donation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransferNotification" ADD CONSTRAINT "TransferNotification_donationId_fkey" FOREIGN KEY ("donationId") REFERENCES "Donation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManualTransferConfirmation" ADD CONSTRAINT "ManualTransferConfirmation_donationId_fkey" FOREIGN KEY ("donationId") REFERENCES "Donation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManualTransferConfirmation" ADD CONSTRAINT "ManualTransferConfirmation_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "TransferNotification"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReceiptDelivery" ADD CONSTRAINT "ReceiptDelivery_donationId_fkey" FOREIGN KEY ("donationId") REFERENCES "Donation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- BASE-05 expand step: backfill exact minor units from the legacy Float amount.
-- Policy: NGN and USD both have 2 decimal places; convert through numeric and
-- round half away from zero to the nearest kobo/cent. Rows in any other
-- currency stay NULL so `node scripts/verify-money-backfill.js` flags them for
-- review. The Float column is kept until totals are verified (contract step).
UPDATE "Donation"
SET "amountMinor" = ROUND(("amount")::numeric * 100)::bigint
WHERE "amountMinor" IS NULL
  AND UPPER("currency") IN ('NGN', 'USD');
