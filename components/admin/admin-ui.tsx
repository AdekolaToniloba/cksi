// components/admin/admin-ui.tsx
//
// Server-compatible building blocks for admin screens. Every panel can show
// loading, empty and unavailable states; "unavailable" is never drawn as zero.
import type { ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function AdminPageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {description && <p className="mt-1 max-w-prose text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  footer,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {children}
        {footer && <div className="mt-4 border-t pt-3 text-xs text-muted-foreground">{footer}</div>}
      </CardContent>
    </Card>
  );
}

export function PanelSkeleton({ title, rows = 3 }: { title: string; rows?: number }) {
  return (
    <Card aria-busy="true">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        <span className="sr-only">Loading</span>
      </CardHeader>
      <CardContent className="space-y-2">
        {Array.from({ length: rows }, (_, index) => (
          <Skeleton key={index} className="h-5 w-full" />
        ))}
      </CardContent>
    </Card>
  );
}

export function Unavailable({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">{children}</p>;
}

export function Notice({ kind, children }: { kind: "ok" | "error" | "info"; children: ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "mb-4 rounded-md border p-3 text-sm",
        kind === "ok"
          ? "border-emerald-300 bg-emerald-50 text-emerald-900"
          : kind === "info"
            ? "border-slate-300 bg-slate-50 text-slate-900"
            : "border-red-300 bg-red-50 text-red-900"
      )}
    >
      {children}
    </p>
  );
}

export function Pagination({
  page,
  pageCount,
  total,
  hrefFor,
  noun,
}: {
  page: number;
  pageCount: number;
  total: number;
  hrefFor: (page: number) => string;
  noun: string;
}) {
  if (pageCount <= 1) {
    return <p className="mt-4 text-sm text-muted-foreground">{`${total} ${noun}${total === 1 ? "" : "s"}`}</p>;
  }
  const linkClass =
    "inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">
        Page {page} of {pageCount} · {total} {noun}s
      </span>
      <span className="flex gap-2">
        {page > 1 ? (
          <Link className={linkClass} href={hrefFor(page - 1)} rel="prev">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
          </Link>
        ) : null}
        {page < pageCount ? (
          <Link className={linkClass} href={hrefFor(page + 1)} rel="next">
            Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : null}
      </span>
    </nav>
  );
}

export type TabLink = { href: string; label: string; active: boolean };

/** Section tabs as ordinary links, so each tab keeps its own URL. */
export function TabLinks({ label, tabs }: { label: string; tabs: TabLink[] }) {
  return (
    <nav aria-label={label} className="mb-6 overflow-x-auto border-b">
      <ul className="flex min-w-max gap-1">
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={tab.active ? "page" : undefined}
              className={cn(
                "inline-block border-b-2 px-4 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                tab.active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function DonationsTabs({ active }: { active: "transactions" | "transfers" | "receipts" }) {
  return (
    <TabLinks
      label="Donations sections"
      tabs={[
        { href: "/admin/donations", label: "Transactions", active: active === "transactions" },
        { href: "/admin/donations/transfers", label: "Bank transfers", active: active === "transfers" },
        { href: "/admin/donations/receipts", label: "Receipts", active: active === "receipts" },
      ]}
    />
  );
}


/** 7 / 28 / 90 day choice as links, so the period lives in the URL. 28 days is the default and has no parameter. */
export function PeriodPicker({ current, basePath, periods }: { current: number; basePath: string; periods: readonly number[] }) {
  return (
    <nav aria-label="Reporting period" className="flex gap-1 rounded-md border p-1">
      {periods.map((days) => (
        <Link
          key={days}
          href={days === 28 ? basePath : `${basePath}?days=${days}`}
          aria-current={days === current ? "page" : undefined}
          className={cn(
            "rounded px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            days === current ? "bg-primary text-primary-foreground" : "hover:bg-muted"
          )}
        >
          {days} days
        </Link>
      ))}
    </nav>
  );
}

/**
 * One series of daily values as thin bars, for additive measures only (views,
 * clicks). Each day has a full-height hover target with its value; the text
 * summary and the table below carry the same information without the chart.
 */
export function DailyBars({
  label,
  rows,
  unit,
  formatDate,
}: {
  label: string;
  rows: { date: string; value: number }[];
  unit: string;
  formatDate: (isoDate: string) => string;
}) {
  if (rows.length === 0) return null;
  const max = Math.max(...rows.map((row) => row.value));
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const peak = rows.reduce((best, row) => (row.value > best.value ? row : best), rows[0]);
  const low = rows.reduce((least, row) => (row.value < least.value ? row : least), rows[0]);
  const fmt = (n: number) => new Intl.NumberFormat("en-GB").format(n);
  return (
    <figure className="mt-4">
      <div className="flex h-16 items-end gap-[2px] border-b border-border" aria-hidden="true">
        {rows.map((row) => (
          <div key={row.date} title={`${formatDate(row.date)}: ${fmt(row.value)} ${unit}`} className="flex h-full min-w-0 flex-1 items-end hover:bg-muted">
            <div
              className="w-full rounded-t-[2px] bg-primary"
              style={{ height: max > 0 ? `${Math.max((row.value / max) * 100, row.value > 0 ? 3 : 0)}%` : "0%" }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted-foreground" aria-hidden="true">
        <span>{formatDate(rows[0].date)}</span>
        <span>{formatDate(rows[rows.length - 1].date)}</span>
      </div>
      <figcaption className="mt-2 text-xs text-muted-foreground">
        {label}: {fmt(total)} {unit} over {rows.length} {rows.length === 1 ? "day" : "days"}. Highest {fmt(peak.value)} on {formatDate(peak.date)}; lowest{" "}
        {fmt(low.value)} on {formatDate(low.date)}.
      </figcaption>
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-muted-foreground underline">Show daily figures</summary>
        <table className="mt-2 w-full">
          <caption className="sr-only">{label} by day</caption>
          <thead>
            <tr className="text-left text-muted-foreground">
              <th scope="col" className="py-1 font-medium">Date</th>
              <th scope="col" className="py-1 text-right font-medium">{unit}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.date} className="border-t">
                <td className="py-1">{formatDate(row.date)}</td>
                <td className="py-1 text-right tabular-nums">{fmt(row.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
