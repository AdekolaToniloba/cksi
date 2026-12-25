// lib/admin/inbox.ts
//
// Staff inbox reads and status changes. Every caller must already have passed
// the admin check (pages: requireAdminAuth, actions: requireAdminForAction).
import "server-only";
import { EnquiryStatus, EnquiryTopic, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/admin/actions";
import { isIsoDate, lagosDateRange } from "@/lib/admin/time";

export const INBOX_PAGE_SIZE = 20;

export const TOPIC_LABELS: Record<EnquiryTopic, string> = {
  TESTING: "Genotype testing",
  COUNSELLING: "Counselling",
  FAMILY_SUPPORT: "Family support",
  DONATIONS: "Donations",
  VOLUNTEERING: "Volunteering",
  PARTNERSHIPS: "Partnerships",
  PRESS: "Press",
  GENERAL: "General",
};

export const STATUS_LABELS: Record<EnquiryStatus, string> = {
  NEW: "New",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
};

export type InboxFilter = {
  /** "open" = NEW and IN_PROGRESS (the default view). */
  status: EnquiryStatus | "open" | "all";
  topic?: EnquiryTopic;
  from?: string;
  to?: string;
};

type Reader = (key: string) => string | null;

export function parseInboxFilter(get: Reader): { filter: InboxFilter; invalid: boolean } {
  let invalid = false;
  const filter: InboxFilter = { status: "open" };
  const status = get("status");
  if (status === "all" || status === "open") filter.status = status;
  else if (status && (Object.values(EnquiryStatus) as string[]).includes(status)) filter.status = status as EnquiryStatus;
  else if (status) invalid = true;

  const topic = get("topic");
  if (topic && (Object.values(EnquiryTopic) as string[]).includes(topic)) filter.topic = topic as EnquiryTopic;
  else if (topic && topic !== "all") invalid = true;

  for (const key of ["from", "to"] as const) {
    const value = get(key);
    if (value && isIsoDate(value)) filter[key] = value;
    else if (value) invalid = true;
  }
  if (filter.from && filter.to && filter.from > filter.to) {
    invalid = true;
    delete filter.from;
    delete filter.to;
  }
  return { filter, invalid };
}

export function inboxWhere(filter: InboxFilter): Prisma.EnquiryWhereInput {
  const where: Prisma.EnquiryWhereInput = {};
  if (filter.status === "open") where.status = { in: ["NEW", "IN_PROGRESS"] };
  else if (filter.status !== "all") where.status = filter.status;
  if (filter.topic) where.topic = filter.topic;
  const range = lagosDateRange(filter.from, filter.to);
  if (range.start || range.end) where.createdAt = { ...(range.start && { gte: range.start }), ...(range.end && { lt: range.end }) };
  return where;
}

export function inboxSearchParams(filter: InboxFilter, page = 1): URLSearchParams {
  const params = new URLSearchParams();
  if (filter.status !== "open") params.set("status", filter.status);
  if (filter.topic) params.set("topic", filter.topic);
  if (filter.from) params.set("from", filter.from);
  if (filter.to) params.set("to", filter.to);
  if (page > 1) params.set("page", String(page));
  return params;
}

export async function listEnquiries(filter: InboxFilter, page: number) {
  const where = inboxWhere(filter);
  const [total, rows] = await Promise.all([
    prisma.enquiry.count({ where }),
    prisma.enquiry.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * INBOX_PAGE_SIZE,
      take: INBOX_PAGE_SIZE,
      // Minimised list fields; the message and contact details are on the detail page.
      select: {
        id: true,
        reference: true,
        source: true,
        topic: true,
        firstName: true,
        lastName: true,
        status: true,
        createdAt: true,
        notifications: { select: { kind: true, state: true } },
      },
    }),
  ]);
  return { rows, total, page, pageCount: Math.max(1, Math.ceil(total / INBOX_PAGE_SIZE)) };
}

export async function getEnquiry(id: string) {
  if (id.length > 64) return null;
  return prisma.enquiry.findUnique({
    where: { id },
    include: {
      notifications: {
        select: { id: true, kind: true, state: true, attempts: true, acceptedAt: true, lastErrorCode: true, nextAttemptAt: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

/** Date of the first enquiry saved to the inbox, or null before cutover. */
export async function inboxStartDate(): Promise<Date | null> {
  const first = await prisma.enquiry.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } });
  return first?.createdAt ?? null;
}

export type StatusChange = "updated" | "unchanged" | "not_found";

/** Records staff follow-up. Opening a mail client does not prove a reply was sent, so this is a manual status. */
export async function setEnquiryStatus(id: string, status: EnquiryStatus, actorId: string): Promise<StatusChange> {
  return prisma.$transaction(async (tx) => {
    const current = await tx.enquiry.findUnique({ where: { id }, select: { status: true } });
    if (!current) return "not_found";
    if (current.status === status) return "unchanged";
    await tx.enquiry.update({
      where: { id },
      data: { status, resolvedAt: status === "RESOLVED" ? new Date() : null },
    });
    await recordAudit(
      { actorId, action: "enquiry.status.changed", targetType: "Enquiry", targetId: id, details: { from: current.status, to: status } },
      tx
    );
    return "updated";
  });
}
