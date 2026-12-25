// components/admin/report-source.tsx
//
// States shared by every external report panel: connect instructions when
// settings are missing, an explanation when the source fails, and a stale
// label when an earlier result is shown. None of them is drawn as zero.
import type { ReactNode } from "react";
import { formatLagosDateTime } from "@/lib/admin/time";
import type { ReportResult } from "@/lib/insights/report";
import { Unavailable } from "@/components/admin/admin-ui";

const CODE_TEXT: Record<string, string> = {
  ACCESS_DENIED: "Google refused access. Give the reporting service account read-only access to this property.",
  NOT_FOUND: "Google could not find this property. Check the property ID or Search Console address.",
  QUOTA_EXCEEDED: "Google's request quota is used up for now. Try again later.",
  TIMEOUT: "Google did not answer in time.",
  NETWORK: "Google could not be reached from the server.",
  CREDENTIALS_INVALID: "The reporting service account key could not be read. Check GA_PRIVATE_KEY.",
  PROVIDER_UNAVAILABLE: "Google reported a temporary problem.",
  REQUEST_REJECTED: "Google rejected the report request.",
  PROVIDER_ERROR: "The report could not be loaded.",
};

export function describeReportCode(code: string): string {
  return CODE_TEXT[code] ?? CODE_TEXT.PROVIDER_ERROR;
}

/** Renders setup or failure states; returns the data (and a stale notice) when there is something to show. */
export function ReportState<T>({
  result,
  connectTitle,
  connectSteps,
  children,
}: {
  result: ReportResult<T>;
  connectTitle: string;
  connectSteps: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (result.status === "not_configured") {
    return (
      <div className="rounded-md border border-dashed p-4 text-sm">
        <p className="font-medium">{connectTitle}</p>
        <div className="mt-2 text-muted-foreground">{connectSteps}</div>
        <p className="mt-2 text-xs text-muted-foreground">Missing settings: {result.missing.join(", ")}</p>
      </div>
    );
  }
  if (result.status === "unavailable") {
    return <Unavailable>{describeReportCode(result.code)} No figures are shown rather than guessed. CKSI records and other screens are unaffected.</Unavailable>;
  }
  return (
    <>
      {result.status === "stale" && (
        <Unavailable>
          Stale: showing the report fetched {formatLagosDateTime(new Date(result.fetchedAt))}. The latest refresh failed. {describeReportCode(result.code)}
        </Unavailable>
      )}
      {children(result.data)}
    </>
  );
}

export function fetchedLabel(result: ReportResult<unknown>): string | null {
  return result.status === "ready" || result.status === "stale" ? `Fetched ${formatLagosDateTime(new Date(result.fetchedAt))} (Lagos)` : null;
}
