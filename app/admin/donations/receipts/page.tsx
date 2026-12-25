// app/admin/donations/receipts/page.tsx
//
// Donations → Receipts: the receipt outbox. Failed receipts can be re-queued by
// an admin; the action is audited. Sending itself stays in lib/receipts/sender.ts.
import Link from "next/link";
import { ReceiptStatus } from "@prisma/client";
import { requireAdminAuth } from "@/lib/auth-helpers";
import { settle } from "@/lib/admin/settle";
import { formatCount, humanize, maskEmail } from "@/lib/admin/format";
import { formatLagosDateTime } from "@/lib/admin/time";
import { clampPage } from "@/lib/admin/donation-reporting";
import { listReceipts, parseReceiptStatus } from "@/lib/admin/receipts";
import { MAX_RECEIPT_ATTEMPTS } from "@/lib/receipts/sender";
import { AdminPageHeader, DonationsTabs, EmptyState, Notice, Pagination, TabLinks, Unavailable } from "@/components/admin/admin-ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { retryReceiptAction } from "./actions";

export const dynamic = "force-dynamic";

type Query = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? null;

const NOTICES: Record<string, { kind: "ok" | "error"; text: string }> = {
  requeued: { kind: "ok", text: "Receipt queued again. It will be sent on the next run." },
  not_failed: { kind: "error", text: "That receipt is no longer marked as failed, so nothing was changed." },
  invalid: { kind: "error", text: "That request was not valid." },
};

export default async function AdminReceiptsPage({ searchParams }: { searchParams: Promise<Query> }) {
  await requireAdminAuth();
  const query = await searchParams;
  const status = parseReceiptStatus(first(query.status));
  const page = clampPage(first(query.page));
  const notice = NOTICES[first(query.notice) ?? ""];
  const result = await settle("donations.receipts", () => listReceipts(status, page));

  const hrefFor = (target: number) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (target > 1) params.set("page", String(target));
    const search = params.toString();
    return search ? `/admin/donations/receipts?${search}` : "/admin/donations/receipts";
  };

  return (
    <div>
      <AdminPageHeader
        title="Donations"
        description="Receipt emails for confirmed gifts. “Sent” means the mail server accepted the message, not that it reached the inbox."
      />
      <DonationsTabs active="receipts" />
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

      <TabLinks
        label="Receipt status"
        tabs={[
          { href: "/admin/donations/receipts", label: "All", active: !status },
          ...Object.values(ReceiptStatus).map((s) => ({
            href: `/admin/donations/receipts?status=${s}`,
            label: `${humanize(s)}${result.ok ? ` (${formatCount(result.value.byStatus[s])})` : ""}`,
            active: status === s,
          })),
        ]}
      />

      {!result.ok ? (
        <Unavailable>Receipts could not be loaded. Try again shortly.</Unavailable>
      ) : result.value.rows.length === 0 ? (
        <EmptyState>{status ? `No ${humanize(status).toLowerCase()} receipts.` : "No receipts have been queued yet."}</EmptyState>
      ) : (
        <>
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Queued</TableHead>
                  <TableHead scope="col">Donation</TableHead>
                  <TableHead scope="col">Recipient</TableHead>
                  <TableHead scope="col">Status</TableHead>
                  <TableHead scope="col">Attempts</TableHead>
                  <TableHead scope="col">Last error</TableHead>
                  <TableHead scope="col">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.value.rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-nowrap">{formatLagosDateTime(row.createdAt)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.donation.paymentReference}</TableCell>
                    <TableCell>{maskEmail(row.email)}</TableCell>
                    <TableCell>
                      {humanize(row.status)}
                      {row.sentAt && <span className="block text-xs text-muted-foreground">{formatLagosDateTime(row.sentAt)}</span>}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {row.attempts} / {MAX_RECEIPT_ATTEMPTS}
                    </TableCell>
                    <TableCell className="max-w-[16rem] text-xs">{row.lastError ?? "—"}</TableCell>
                    <TableCell>
                      {row.status === "FAILED" && (
                        <form action={retryReceiptAction}>
                          <input type="hidden" name="receiptId" value={row.id} />
                          <button
                            type="submit"
                            className="rounded-md border px-3 py-1 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            Retry
                          </button>
                        </form>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination page={result.value.page} pageCount={result.value.pageCount} total={result.value.total} hrefFor={hrefFor} noun="receipt" />
        </>
      )}
      <p className="mt-6 text-xs text-muted-foreground">
        Failed receipts are retried automatically up to {MAX_RECEIPT_ATTEMPTS} times. Retry gives a failed receipt a fresh set of attempts. See{" "}
        <Link className="underline" href="/admin/donations">
          Transactions
        </Link>{" "}
        for the gift itself.
      </p>
    </div>
  );
}
