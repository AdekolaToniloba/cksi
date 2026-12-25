// lib/notifications/worker.ts
//
// Sends queued enquiry and volunteer emails (NotificationDelivery). Donation
// receipts have their own outbox and worker (lib/receipts/sender.ts).
//
// - Due rows are claimed atomically (UPDATE ... FOR UPDATE SKIP LOCKED), so
//   concurrent workers never claim the same row at the same time.
// - A claim expires after CLAIM_TTL_MS; a crashed worker's rows are picked up
//   again by the next run.
// - Each claim counts as an attempt. Failures back off (1, 5, 15, 60 minutes)
//   and stop after MAX_NOTIFICATION_ATTEMPTS, leaving the row FAILED for an
//   audited retry in Settings.
// - Content is rendered from the source record at send time; nothing about the
//   message is stored on the delivery row except a sanitised error code.
// Delivery is at-least-once: if a worker dies after the SMTP server accepted a
// message but before ACCEPTED is saved, or a claim expires mid-send, that
// message can be sent twice. SMTP acceptance is not proof of inbox delivery.
import "server-only";
import type { NotificationKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/monitoring/logger";
import { getMailTransport, MailConfigError, type MailTransport } from "@/lib/mail/transport";
import { describeError } from "@/lib/receipts/sender";
import { getSiteOrigin } from "@/lib/payments/bachs/config";
import { resolveAlertRouting } from "@/lib/notifications/recipients";
import {
  enquiryAcknowledgement,
  enquiryStaffAlert,
  volunteerAcknowledgement,
  volunteerStaffAlert,
  type RenderedMail,
} from "@/lib/notifications/templates";

export const MAX_NOTIFICATION_ATTEMPTS = 5;
export const CLAIM_TTL_MS = 5 * 60_000;
const DEFAULT_BATCH = 20;
const MAX_BATCH = 100;
const BACKOFF_MINUTES = [1, 5, 15, 60];

/** Wait before the next try after `attempts` tries: 1, 5, 15, then 60 minutes. */
export function notificationRetryDelayMs(attempts: number): number {
  return BACKOFF_MINUTES[Math.min(Math.max(attempts, 1), BACKOFF_MINUTES.length) - 1] * 60_000;
}

export type NotificationRunSummary = {
  claimed: number;
  accepted: number;
  retrying: number;
  failed: number;
  cancelled: number;
  /** Expired claims from an earlier run that were picked up again. */
  recovered: number;
  /** Expired claims that had no attempts left and were marked FAILED. */
  expiredExhausted: number;
};

type ClaimedRow = {
  id: string;
  kind: NotificationKind;
  eventKey: string;
  attempts: number;
  enquiryId: string | null;
  volunteerId: string | null;
};

class DeliveryError extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = "DeliveryError";
  }
}

async function claimDue(now: Date, limit: number): Promise<ClaimedRow[]> {
  const expiry = new Date(now.getTime() + CLAIM_TTL_MS);
  return prisma.$queryRaw<ClaimedRow[]>`
    UPDATE "NotificationDelivery"
    SET "state" = 'SENDING', "claimExpiresAt" = ${expiry}, "attempts" = "attempts" + 1, "updatedAt" = ${now}
    WHERE "id" IN (
      SELECT "id" FROM "NotificationDelivery"
      WHERE "attempts" < ${MAX_NOTIFICATION_ATTEMPTS}
        AND (("state" = 'PENDING' AND "nextAttemptAt" <= ${now})
          OR ("state" = 'SENDING' AND "claimExpiresAt" < ${now}))
      ORDER BY "nextAttemptAt" ASC
      LIMIT ${limit}
      FOR UPDATE SKIP LOCKED
    )
    RETURNING "id", "kind", "eventKey", "attempts", "enquiryId", "volunteerId"`;
}

type RenderContext = {
  siteOrigin: string;
  replyTo: string | null;
  staffRecipient: () => Promise<string>;
};

/** Resolves the recipient and content from the source record, or null when the source is gone. */
async function render(row: ClaimedRow, context: RenderContext): Promise<{ to: string; mail: RenderedMail } | null> {
  if (row.enquiryId) {
    const enquiry = await prisma.enquiry.findUnique({
      where: { id: row.enquiryId },
      select: { id: true, reference: true, firstName: true, email: true },
    });
    if (!enquiry) return null;
    if (row.kind === "ENQUIRY_ACKNOWLEDGEMENT") {
      return { to: enquiry.email, mail: enquiryAcknowledgement({ firstName: enquiry.firstName, reference: enquiry.reference, replyTo: context.replyTo }) };
    }
    if (row.kind === "ENQUIRY_STAFF_ALERT") {
      return {
        to: await context.staffRecipient(),
        mail: enquiryStaffAlert({ reference: enquiry.reference, inboxUrl: `${context.siteOrigin}/admin/inbox/${enquiry.id}` }),
      };
    }
  }
  if (row.volunteerId) {
    const volunteer = await prisma.volunteer.findUnique({ where: { id: row.volunteerId }, select: { name: true, email: true } });
    if (!volunteer) return null;
    if (row.kind === "VOLUNTEER_ACKNOWLEDGEMENT") {
      return { to: volunteer.email, mail: volunteerAcknowledgement({ name: volunteer.name, replyTo: context.replyTo }) };
    }
    if (row.kind === "VOLUNTEER_STAFF_ALERT") {
      return { to: await context.staffRecipient(), mail: volunteerStaffAlert({ volunteersUrl: `${context.siteOrigin}/admin/volunteers?status=PENDING` }) };
    }
  }
  throw new DeliveryError("KIND_SOURCE_MISMATCH");
}

export async function processNotifications(
  options: { limit?: number; now?: Date; transport?: MailTransport } = {}
): Promise<NotificationRunSummary> {
  const now = options.now ?? new Date();
  const limit = Math.min(Math.max(options.limit ?? DEFAULT_BATCH, 1), MAX_BATCH);
  const summary: NotificationRunSummary = { claimed: 0, accepted: 0, retrying: 0, failed: 0, cancelled: 0, recovered: 0, expiredExhausted: 0 };

  const exhausted = await prisma.notificationDelivery.updateMany({
    where: { state: "SENDING", claimExpiresAt: { lt: now }, attempts: { gte: MAX_NOTIFICATION_ATTEMPTS } },
    data: { state: "FAILED", claimExpiresAt: null, lastErrorCode: "CLAIM_EXPIRED" },
  });
  summary.expiredExhausted = exhausted.count;
  summary.recovered = await prisma.notificationDelivery.count({ where: { state: "SENDING", claimExpiresAt: { lt: now } } });

  const claimed = await claimDue(now, limit);
  summary.claimed = claimed.length;
  if (claimed.length === 0) return summary;

  let transport: MailTransport | null = options.transport ?? null;
  let transportError: string | null = null;
  if (!transport) {
    try {
      transport = getMailTransport();
    } catch (error) {
      transportError = error instanceof MailConfigError ? "MAIL_NOT_CONFIGURED" : "MAIL_TRANSPORT_ERROR";
    }
  }

  let siteOrigin = "";
  try {
    siteOrigin = getSiteOrigin();
  } catch {
    siteOrigin = "";
  }
  let routing: Awaited<ReturnType<typeof resolveAlertRouting>> | null = null;
  const context: RenderContext = {
    siteOrigin,
    replyTo: process.env.EMAIL_REPLY_TO?.trim() || null,
    staffRecipient: async () => {
      routing ??= await resolveAlertRouting();
      if (routing.status !== "configured") throw new DeliveryError("ROUTING_NOT_CONFIGURED");
      return routing.recipient.address;
    },
  };

  for (const row of claimed) {
    try {
      if (!transport) throw new DeliveryError(transportError ?? "MAIL_TRANSPORT_ERROR");
      if (!context.siteOrigin && row.kind.endsWith("STAFF_ALERT")) throw new DeliveryError("SITE_URL_NOT_CONFIGURED");
      const rendered = await render(row, context);
      if (!rendered) {
        await prisma.notificationDelivery.updateMany({
          where: { id: row.id, state: "SENDING" },
          data: { state: "CANCELLED", claimExpiresAt: null, lastErrorCode: "SOURCE_REMOVED" },
        });
        summary.cancelled += 1;
        continue;
      }
      await transport.send({ to: rendered.to, ...rendered.mail, headers: { "X-Entity-Ref-ID": row.eventKey } });
      await prisma.notificationDelivery.updateMany({
        where: { id: row.id, state: "SENDING" },
        data: { state: "ACCEPTED", acceptedAt: new Date(), claimExpiresAt: null, lastErrorCode: null },
      });
      summary.accepted += 1;
    } catch (error) {
      const code = error instanceof DeliveryError ? error.code : describeError(error) || "SEND_FAILED";
      const giveUp = row.attempts >= MAX_NOTIFICATION_ATTEMPTS;
      await prisma.notificationDelivery.updateMany({
        where: { id: row.id, state: "SENDING" },
        data: giveUp
          ? { state: "FAILED", claimExpiresAt: null, lastErrorCode: code }
          : {
              state: "PENDING",
              claimExpiresAt: null,
              lastErrorCode: code,
              nextAttemptAt: new Date(now.getTime() + notificationRetryDelayMs(row.attempts)),
            },
      });
      if (giveUp) summary.failed += 1;
      else summary.retrying += 1;
      logger.warn("Notification email not sent", { deliveryId: row.id, kind: row.kind, attempt: row.attempts, code });
    }
  }
  return summary;
}
