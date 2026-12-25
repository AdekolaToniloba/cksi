// lib/admin/operations.ts
//
// Safe operational status for Settings and Overview: mail outcomes, failed
// deliveries and integration readiness. Never returns secrets; a variable
// being present is reported as "Configured", and only evidence of a working
// integration (for example an accepted email) is reported as "Verified".
import "server-only";
import { NotificationKind, NotificationState, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/admin/actions";
import { getMailTransport, MailConfigError, type MailTransport } from "@/lib/mail/transport";
import { getSiteOrigin, getBachsConfig } from "@/lib/payments/bachs/config";
import { parseRecipientConfig, resolveAlertRouting } from "@/lib/notifications/recipients";
import { testAlert } from "@/lib/notifications/templates";
import { describeError } from "@/lib/receipts/sender";
import { getContactIntakeMode } from "@/lib/enquiries/intake";

export type Readiness = "Verified" | "Configured" | "Unavailable" | "Not configured";
export type IntegrationStatus = { name: string; readiness: Readiness; detail: string };

const VERIFIED_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
/** A queued job this far past its due time means the scheduler is not running it. */
export const OVERDUE_AFTER_MS = 15 * 60 * 1000;

export const KIND_LABELS: Record<NotificationKind, string> = {
  ENQUIRY_ACKNOWLEDGEMENT: "Enquiry acknowledgement",
  ENQUIRY_STAFF_ALERT: "Enquiry staff alert",
  VOLUNTEER_ACKNOWLEDGEMENT: "Volunteer acknowledgement",
  VOLUNTEER_STAFF_ALERT: "Volunteer staff alert",
};

export type MailSummary = {
  notifications: Record<NotificationKind, Record<NotificationState, number>>;
  receipts: { pending: number; sent: number; failed: number };
  overdue: number;
  lastAccepted: Date | null;
  lastReceiptSent: Date | null;
};

export async function loadMailSummary(now: Date = new Date()): Promise<MailSummary> {
  const [groups, receiptGroups, overdue, lastAccepted, lastReceipt] = await Promise.all([
    prisma.notificationDelivery.groupBy({ by: ["kind", "state"], _count: { _all: true } }),
    prisma.receiptDelivery.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.notificationDelivery.count({
      where: { state: "PENDING", nextAttemptAt: { lt: new Date(now.getTime() - OVERDUE_AFTER_MS) } },
    }),
    prisma.notificationDelivery.findFirst({ where: { acceptedAt: { not: null } }, orderBy: { acceptedAt: "desc" }, select: { acceptedAt: true } }),
    prisma.receiptDelivery.findFirst({ where: { sentAt: { not: null } }, orderBy: { sentAt: "desc" }, select: { sentAt: true } }),
  ]);
  const empty = () => Object.fromEntries(Object.values(NotificationState).map((s) => [s, 0])) as Record<NotificationState, number>;
  const notifications = Object.fromEntries(Object.values(NotificationKind).map((k) => [k, empty()])) as MailSummary["notifications"];
  for (const g of groups) notifications[g.kind][g.state] = g._count._all;
  const receiptCount = (status: string) => receiptGroups.find((g) => g.status === status)?._count._all ?? 0;
  return {
    notifications,
    receipts: { pending: receiptCount("PENDING"), sent: receiptCount("SENT"), failed: receiptCount("FAILED") },
    overdue,
    lastAccepted: lastAccepted?.acceptedAt ?? null,
    lastReceiptSent: lastReceipt?.sentAt ?? null,
  };
}

export const FAILED_PAGE_SIZE = 20;

export async function listFailedNotifications(page: number) {
  const where: Prisma.NotificationDeliveryWhereInput = { state: "FAILED" };
  const [total, rows] = await Promise.all([
    prisma.notificationDelivery.count({ where }),
    prisma.notificationDelivery.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * FAILED_PAGE_SIZE,
      take: FAILED_PAGE_SIZE,
      select: {
        id: true,
        kind: true,
        attempts: true,
        lastErrorCode: true,
        updatedAt: true,
        enquiry: { select: { id: true, reference: true } },
        volunteerId: true,
      },
    }),
  ]);
  return { rows, total, page, pageCount: Math.max(1, Math.ceil(total / FAILED_PAGE_SIZE)) };
}

export type RetryOutcome = "requeued" | "not_failed";

/** Gives a FAILED delivery a fresh set of attempts. Only FAILED rows move; audited. */
export async function retryFailedNotification(id: string, actorId: string): Promise<RetryOutcome> {
  return prisma.$transaction(async (tx) => {
    const moved = await tx.notificationDelivery.updateMany({
      where: { id, state: "FAILED" },
      data: { state: "PENDING", attempts: 0, nextAttemptAt: new Date(), claimExpiresAt: null, lastErrorCode: null },
    });
    if (moved.count === 0) return "not_failed";
    await recordAudit({ actorId, action: "notification.retried", targetType: "NotificationDelivery", targetId: id }, tx);
    return "requeued";
  });
}

export type TestAlertOutcome = { ok: true } | { ok: false; code: string };

/** Sends a test alert to the currently selected approved mailbox only. Audited. */
export async function sendTestAlert(actorId: string, transport?: MailTransport): Promise<TestAlertOutcome> {
  const routing = await resolveAlertRouting();
  if (routing.status !== "configured") return { ok: false, code: "ROUTING_NOT_CONFIGURED" };
  let outcome: TestAlertOutcome;
  try {
    const mailer = transport ?? getMailTransport();
    let settingsUrl = "/admin/settings";
    try {
      settingsUrl = `${getSiteOrigin()}/admin/settings`;
    } catch {
      // keep the relative path
    }
    await mailer.send({ to: routing.recipient.address, ...testAlert({ settingsUrl }) });
    outcome = { ok: true };
  } catch (error) {
    outcome = { ok: false, code: error instanceof MailConfigError ? "MAIL_NOT_CONFIGURED" : describeError(error) || "SEND_FAILED" };
  }
  await recordAudit({
    actorId,
    action: "settings.test_alert.sent",
    targetType: "NotificationPreference",
    targetId: "default",
    details: { label: routing.recipient.label, ok: outcome.ok, ...(outcome.ok ? {} : { code: outcome.code }) },
  });
  return outcome;
}

function present(...names: string[]): boolean {
  return names.every((name) => Boolean(process.env[name]?.trim()));
}

export async function loadIntegrationStatus(now: Date = new Date()): Promise<IntegrationStatus[]> {
  const recent = new Date(now.getTime() - VERIFIED_WINDOW_MS);
  const [lastMailOk, lastStaffAlertOk, latestNotification, overdue] = await Promise.all([
    prisma.notificationDelivery.findFirst({ where: { acceptedAt: { gte: recent } }, orderBy: { acceptedAt: "desc" }, select: { acceptedAt: true } }),
    prisma.notificationDelivery.findFirst({
      where: { acceptedAt: { gte: recent }, kind: { in: ["ENQUIRY_STAFF_ALERT", "VOLUNTEER_STAFF_ALERT"] } },
      orderBy: { acceptedAt: "desc" },
      select: { acceptedAt: true },
    }),
    prisma.notificationDelivery.findFirst({ where: { attempts: { gt: 0 } }, orderBy: { updatedAt: "desc" }, select: { state: true, lastErrorCode: true } }),
    prisma.notificationDelivery.count({ where: { state: "PENDING", nextAttemptAt: { lt: new Date(now.getTime() - OVERDUE_AFTER_MS) } } }),
  ]);

  const statuses: IntegrationStatus[] = [];

  const mailConfigured = present("EMAIL_SERVER_HOST", "EMAIL_SERVER_USER", "EMAIL_SERVER_PASSWORD", "EMAIL_FROM");
  const lastFailed = latestNotification && latestNotification.state !== "ACCEPTED" && latestNotification.lastErrorCode;
  statuses.push({
    name: "Outgoing mail (SMTP)",
    readiness: !mailConfigured ? "Not configured" : lastFailed ? "Unavailable" : lastMailOk ? "Verified" : "Configured",
    detail: !mailConfigured
      ? "Set EMAIL_SERVER_HOST, EMAIL_SERVER_USER, EMAIL_SERVER_PASSWORD and EMAIL_FROM."
      : lastFailed
        ? `The most recent send failed (${latestNotification.lastErrorCode}).`
        : lastMailOk
          ? "The mail server accepted a message in the last 30 days."
          : "Settings are present but no message has been accepted yet.",
  });

  const recipients = parseRecipientConfig();
  statuses.push({
    name: "Staff alert routing",
    readiness: !recipients.primary ? "Not configured" : lastStaffAlertOk ? "Verified" : "Configured",
    detail: !recipients.primary
      ? "Set CKSI_NOTIFICATION_RECIPIENTS. Submissions are still saved; staff alerts wait until routing exists."
      : `${recipients.recipients.length} approved mailbox${recipients.recipients.length === 1 ? "" : "es"}${
          recipients.problems.length ? `; ${recipients.problems.length} invalid entr${recipients.problems.length === 1 ? "y" : "ies"} ignored` : ""
        }.`,
  });

  const mode = getContactIntakeMode();
  statuses.push({
    name: "Contact and partnership intake",
    readiness: "Configured",
    detail: mode === "inbox" ? "Saved to this inbox (CONTACT_INTAKE_MODE=inbox)." : "Still written to Google Sheets. Set CONTACT_INTAKE_MODE=inbox after the scheduler is verified.",
  });

  statuses.push({
    name: "Scheduled jobs",
    readiness: !present("CRON_SECRET") ? "Not configured" : overdue > 0 ? "Unavailable" : "Configured",
    detail: !present("CRON_SECRET")
      ? "CRON_SECRET is not set. Emails are attempted right after each submission, and the scheduler is needed as the backstop."
      : overdue > 0
        ? `${overdue} queued email${overdue === 1 ? " is" : "s are"} more than 15 minutes overdue. Check the scheduler.`
        : "A scheduler credential is present. Confirm the schedule in the hosting dashboard (see SETUP.md).",
  });

  let payments: IntegrationStatus;
  if (!present("BACHS_API_KEY")) {
    payments = { name: "Card payments (Bachs)", readiness: "Not configured", detail: "Card checkout is off." };
  } else {
    try {
      const config = getBachsConfig();
      payments = {
        name: "Card payments (Bachs)",
        readiness: "Configured",
        detail: `${config.environment === "LIVE" ? "Live" : "Sandbox"} mode; checkout ${config.checkoutEnabled ? "enabled" : "disabled"}; webhook secret ${
          config.webhookSecret ? "set" : "missing"
        }; account ${config.accountId ? "bound" : "not bound"}.`,
      };
    } catch {
      payments = { name: "Card payments (Bachs)", readiness: "Unavailable", detail: "The Bachs settings are invalid; card checkout is off." };
    }
  }
  statuses.push(payments);

  statuses.push({
    name: "Bank transfer details",
    readiness: process.env.BANK_TRANSFER_DETAILS_CONFIRMED?.trim() === "true" ? "Configured" : "Not configured",
    detail:
      process.env.BANK_TRANSFER_DETAILS_CONFIRMED?.trim() === "true"
        ? "Confirmed account details are shown on the donate page."
        : "Bank details are hidden from donors until BANK_TRANSFER_DETAILS_CONFIRMED=true.",
  });

  return statuses;
}
