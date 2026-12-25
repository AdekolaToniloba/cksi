// lib/admin/overview.ts
//
// Typed server-side queries for the admin Overview. Replaces the four
// /api/admin/stats/* requests and the invented fallback figures they fed.
// Every count comes from a successful query; a failed query is reported as
// unavailable, never as zero.
import "server-only";
import type { EnquiryTopic, VolunteerCapacity, VolunteerStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/monitoring/logger";
import type { InstantRange, ReportingWindow } from "@/lib/admin/time";
import {
  countNeedsReconciliation,
  summarizeConfirmedGifts,
  type CurrencyTotal,
} from "@/lib/admin/donation-reporting";

export type AttentionItem = {
  key: string;
  label: string;
  /** null when the count could not be loaded. */
  count: number | null;
  href: string;
  description: string;
};

type AttentionSource = Omit<AttentionItem, "count"> & { load: () => Promise<number> };

/** Work that needs a person, regardless of any date filter. Extended by later packages. */
export function attentionSources(): AttentionSource[] {
  return [
    {
      key: "enquiries",
      label: "Enquiries awaiting a response",
      href: "/admin/inbox",
      description: "New and in-progress messages in the inbox.",
      load: () => prisma.enquiry.count({ where: { status: { in: ["NEW", "IN_PROGRESS"] } } }),
    },
    {
      key: "volunteers",
      label: "Pending volunteer applications",
      href: "/admin/volunteers?status=PENDING",
      description: "Applications nobody has reviewed yet.",
      load: () => prisma.volunteer.count({ where: { status: "PENDING" } }),
    },
    {
      key: "transfers",
      label: "Unverified bank transfer notices",
      href: "/admin/donations/transfers",
      description: "Donor notices waiting to be matched against the bank statement.",
      load: () => prisma.transferNotification.count({ where: { status: "UNVERIFIED" } }),
    },
    {
      key: "payment-review",
      label: "Card payments held for review",
      href: "/admin/donations?review=1",
      description: "Payments whose amount, currency or reference did not match.",
      load: () => prisma.paymentAttempt.count({ where: { status: "REVIEW_REQUIRED" } }),
    },
    {
      key: "receipts",
      label: "Failed donation receipts",
      href: "/admin/donations/receipts?status=FAILED",
      description: "Receipts the mail server rejected or could not take.",
      load: () => prisma.receiptDelivery.count({ where: { status: "FAILED" } }),
    },
    {
      key: "notifications",
      label: "Failed enquiry or volunteer emails",
      href: "/admin/settings",
      description: "Acknowledgements or staff alerts that could not be sent. The submissions themselves are saved.",
      load: () => prisma.notificationDelivery.count({ where: { state: "FAILED" } }),
    },
  ];
}

export async function loadAttention(sources: AttentionSource[] = attentionSources()): Promise<AttentionItem[]> {
  const results = await Promise.allSettled(sources.map((source) => source.load()));
  return sources.map(({ load: _load, ...item }, index) => {
    const result = results[index];
    if (result.status === "rejected") {
      logger.warn("Overview count unavailable", {
        key: item.key,
        error: result.reason instanceof Error ? result.reason.name : "Unknown error",
      });
      return { ...item, count: null };
    }
    return { ...item, count: result.value };
  });
}

export type Change = { absolute: number; percent: number | null };

/** Percent change, or only the absolute change when the earlier value was zero. */
export function compare(current: number, previous: number): Change {
  return { absolute: current - previous, percent: previous === 0 ? null : Math.round(((current - previous) / previous) * 100) };
}

function between(range: InstantRange) {
  return { gte: range.start, lt: range.end };
}

export type GivingTrend = {
  current: CurrencyTotal[];
  previous: CurrencyTotal[];
  /** All-time COMPLETED rows that lack an exact amount or confirmation date. */
  needsReconciliation: number;
};

export async function loadGivingTrend(window: ReportingWindow): Promise<GivingTrend> {
  const [current, previous, needsReconciliation] = await Promise.all([
    summarizeConfirmedGifts({ confirmedAt: between(window.current) }),
    summarizeConfirmedGifts({ confirmedAt: between(window.previous) }),
    countNeedsReconciliation(),
  ]);
  return { current, previous, needsReconciliation };
}

export type ApplicationTrend = {
  current: number;
  previous: number;
  byStatus: { status: VolunteerStatus; count: number }[];
  byCapacity: { capacity: VolunteerCapacity; count: number }[];
};

export async function loadApplicationTrend(window: ReportingWindow): Promise<ApplicationTrend> {
  const cohort = { createdAt: between(window.current) };
  const [current, previous, byStatus, byCapacity] = await Promise.all([
    prisma.volunteer.count({ where: cohort }),
    prisma.volunteer.count({ where: { createdAt: between(window.previous) } }),
    prisma.volunteer.groupBy({ by: ["status"], where: cohort, _count: { _all: true } }),
    prisma.volunteer.groupBy({ by: ["capacity"], where: cohort, _count: { _all: true } }),
  ]);
  return {
    current,
    previous,
    byStatus: byStatus.map((g) => ({ status: g.status, count: g._count._all })).sort((a, b) => b.count - a.count),
    byCapacity: byCapacity.map((g) => ({ capacity: g.capacity, count: g._count._all })).sort((a, b) => b.count - a.count),
  };
}


export type EnquiryTrend = {
  current: number;
  previous: number;
  byTopic: { topic: EnquiryTopic; count: number }[];
  /** First inbox record; earlier messages live in the historic Google Sheet. */
  inboxStartedAt: Date | null;
};

export async function loadEnquiryTrend(window: ReportingWindow): Promise<EnquiryTrend> {
  const [current, previous, byTopic, first] = await Promise.all([
    prisma.enquiry.count({ where: { createdAt: between(window.current) } }),
    prisma.enquiry.count({ where: { createdAt: between(window.previous) } }),
    prisma.enquiry.groupBy({ by: ["topic"], where: { createdAt: between(window.current) }, _count: { _all: true } }),
    prisma.enquiry.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
  ]);
  return {
    current,
    previous,
    byTopic: byTopic.map((g) => ({ topic: g.topic, count: g._count._all })).sort((a, b) => b.count - a.count),
    inboxStartedAt: first?.createdAt ?? null,
  };
}
