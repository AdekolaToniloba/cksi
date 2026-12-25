-- Admin inbox and notification outbox (ADMIN_API_PLAN.md, work package 2).
--
-- Purpose: store contact/partnership enquiries in PostgreSQL as the staff inbox,
-- queue acknowledgement and staff-alert emails for enquiries and volunteer
-- applications, and remember the staff alert mailbox chosen in Settings.
--
-- Data migration: none. Only new types, tables, indexes and constraints are
-- created; no existing table or row is changed. Historic contact rows stay in
-- Google Sheets and are not imported.
--
-- Risk: low. Additive only. Deploy this migration before the code that uses it.
-- Deleting a Volunteer now also deletes its queued NotificationDelivery rows
-- (ON DELETE CASCADE), which cancels them; Volunteer rows themselves are unchanged.
--
-- Rollback: roll the application back first. The tables can stay in place
-- unused (preferred: they hold accepted messages). Dropping them would lose
-- saved enquiries, so it is out of scope for this project.
--
-- Verification:
--   SELECT to_regclass('"Enquiry"'), to_regclass('"NotificationDelivery"'), to_regclass('"NotificationPreference"');
--   SELECT conname FROM pg_constraint WHERE conname = 'NotificationDelivery_exactly_one_source';

-- CreateEnum
CREATE TYPE "EnquirySource" AS ENUM ('CONTACT_FORM', 'PARTNERSHIP_FORM');

-- CreateEnum
CREATE TYPE "EnquiryTopic" AS ENUM ('TESTING', 'COUNSELLING', 'FAMILY_SUPPORT', 'DONATIONS', 'VOLUNTEERING', 'PARTNERSHIPS', 'PRESS', 'GENERAL');

-- CreateEnum
CREATE TYPE "EnquiryStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'RESOLVED');

-- CreateEnum
CREATE TYPE "NotificationKind" AS ENUM ('ENQUIRY_ACKNOWLEDGEMENT', 'ENQUIRY_STAFF_ALERT', 'VOLUNTEER_ACKNOWLEDGEMENT', 'VOLUNTEER_STAFF_ALERT');

-- CreateEnum
CREATE TYPE "NotificationState" AS ENUM ('PENDING', 'SENDING', 'ACCEPTED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "Enquiry" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "source" "EnquirySource" NOT NULL,
    "topic" "EnquiryTopic" NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "message" TEXT NOT NULL,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'NEW',
    "submissionKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "Enquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationDelivery" (
    "id" TEXT NOT NULL,
    "enquiryId" TEXT,
    "volunteerId" TEXT,
    "kind" "NotificationKind" NOT NULL,
    "eventKey" TEXT NOT NULL,
    "state" "NotificationState" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "claimExpiresAt" TIMESTAMP(3),
    "acceptedAt" TIMESTAMP(3),
    "lastErrorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationPreference" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "recipientLabel" TEXT NOT NULL,
    "changedById" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Enquiry_reference_key" ON "Enquiry"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "Enquiry_submissionKey_key" ON "Enquiry"("submissionKey");

-- CreateIndex
CREATE INDEX "Enquiry_status_createdAt_idx" ON "Enquiry"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Enquiry_topic_createdAt_idx" ON "Enquiry"("topic", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationDelivery_eventKey_key" ON "NotificationDelivery"("eventKey");

-- CreateIndex
CREATE INDEX "NotificationDelivery_state_nextAttemptAt_idx" ON "NotificationDelivery"("state", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "NotificationDelivery_enquiryId_idx" ON "NotificationDelivery"("enquiryId");

-- CreateIndex
CREATE INDEX "NotificationDelivery_volunteerId_idx" ON "NotificationDelivery"("volunteerId");

-- AddForeignKey
ALTER TABLE "NotificationDelivery" ADD CONSTRAINT "NotificationDelivery_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationDelivery" ADD CONSTRAINT "NotificationDelivery_volunteerId_fkey" FOREIGN KEY ("volunteerId") REFERENCES "Volunteer"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Each delivery belongs to exactly one enquiry or one volunteer.
ALTER TABLE "NotificationDelivery" ADD CONSTRAINT "NotificationDelivery_exactly_one_source"
  CHECK ((("enquiryId" IS NOT NULL)::int + ("volunteerId" IS NOT NULL)::int) = 1);

-- Attempts are never negative.
ALTER TABLE "NotificationDelivery" ADD CONSTRAINT "NotificationDelivery_attempts_nonnegative" CHECK ("attempts" >= 0);
