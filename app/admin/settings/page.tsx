// app/admin/settings/page.tsx
//
// Settings: choose the staff alert mailbox from approved, deployment-managed
// addresses; inspect and retry failed emails; see integration readiness.
// Everything else (credentials, bank details, payment activation) stays in
// deployment configuration and is never editable or shown here.
import Link from "next/link";
import { requireAdminAuth } from "@/lib/auth-helpers";
import { settle } from "@/lib/admin/settle";
import { clampPage } from "@/lib/admin/donation-reporting";
import { formatLagosDateTime } from "@/lib/admin/time";
import { formatCount, maskEmail } from "@/lib/admin/format";
import { parseRecipientConfig, resolveAlertRouting } from "@/lib/notifications/recipients";
import { MAX_NOTIFICATION_ATTEMPTS } from "@/lib/notifications/worker";
import { KIND_LABELS, listFailedNotifications, loadIntegrationStatus, loadMailSummary, type Readiness } from "@/lib/admin/operations";
import { AdminPageHeader, EmptyState, Notice, Pagination, Panel, Unavailable } from "@/components/admin/admin-ui";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { retryNotificationAction, selectAlertRecipientAction, sendTestAlertAction } from "./actions";
import { NotificationKind } from "@prisma/client";

export const dynamic = "force-dynamic";

type Query = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? null;

const NOTICES: Record<string, { kind: "ok" | "error"; text: string }> = {
  recipient_updated: { kind: "ok", text: "Staff alerts will go to the selected mailbox." },
  recipient_unchanged: { kind: "ok", text: "That mailbox was already selected." },
  retry_requeued: { kind: "ok", text: "Email queued again." },
  retry_not_failed: { kind: "error", text: "That email is no longer marked as failed, so nothing was changed." },
  test_sent: { kind: "ok", text: "Test alert accepted by the mail server. Check the selected mailbox." },
  test_failed: { kind: "error", text: "The test alert was not sent." },
  invalid: { kind: "error", text: "That request was not valid." },
};

const READINESS_STYLE: Record<Readiness, string> = {
  Verified: "border-emerald-400 text-emerald-900",
  Configured: "border-sky-400 text-sky-900",
  Unavailable: "border-amber-400 text-amber-900",
  "Not configured": "border-muted-foreground/40 text-muted-foreground",
};

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<Query> }) {
  await requireAdminAuth();
  const query = await searchParams;
  const noticeKey = first(query.notice) ?? "";
  const notice = NOTICES[noticeKey];
  const code = first(query.code);
  const page = clampPage(first(query.page));
  const config = parseRecipientConfig();

  const [routing, failures, mail, integrations] = await Promise.all([
    settle("settings.routing", () => resolveAlertRouting(config)),
    settle("settings.failures", () => listFailedNotifications(page)),
    settle("settings.mail", () => loadMailSummary()),
    settle("settings.integrations", () => loadIntegrationStatus()),
  ]);

  return (
    <div>
      <AdminPageHeader title="Settings" description="Staff alert routing, email failures and the state of each connected service." />
      {notice && (
        <Notice kind={notice.kind}>
          {notice.text}
          {noticeKey === "test_failed" && code ? ` Reason: ${code.slice(0, 80)}.` : ""}
        </Notice>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Staff alert mailbox"
          description="New enquiries and volunteer applications send a short alert here. Alerts never include the message."
        >
          {!routing.ok ? (
            <Unavailable>The current selection could not be loaded.</Unavailable>
          ) : routing.value.status === "not_configured" ? (
            <Unavailable>
              No approved mailbox is configured. Set CKSI_NOTIFICATION_RECIPIENTS in the deployment. Submissions are still saved and listed in the
              Inbox; their alerts wait and can be retried once routing exists.
            </Unavailable>
          ) : config.recipients.length === 1 ? (
            <p className="text-sm">
              Alerts go to <strong>{config.recipients[0].label}</strong> ({maskEmail(config.recipients[0].address)}). Only one mailbox is approved,
              so there is nothing to choose.
            </p>
          ) : (
            <form action={selectAlertRecipientAction} className="space-y-3">
              <fieldset className="space-y-2">
                <legend className="mb-1 text-sm font-medium">Send alerts to</legend>
                {config.recipients.map((recipient, index) => (
                  <label key={recipient.label} className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="label"
                      value={recipient.label}
                      defaultChecked={routing.value.status === "configured" && routing.value.recipient.label === recipient.label}
                      className="h-4 w-4"
                    />
                    <span>
                      <strong>{recipient.label}</strong> ({maskEmail(recipient.address)}){index === 0 ? " · primary" : ""}
                    </span>
                  </label>
                ))}
              </fieldset>
              <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Save
              </button>
            </form>
          )}
          {routing.ok && routing.value.status === "configured" && routing.value.staleSelection && (
            <p className="mt-3 text-sm text-amber-800">The previously selected mailbox is no longer approved; alerts are going to the primary mailbox.</p>
          )}
          {config.problems.length > 0 && (
            <ul className="mt-3 list-disc pl-5 text-sm text-amber-800">
              {config.problems.map((problem) => (
                <li key={problem}>{problem} (ignored)</li>
              ))}
            </ul>
          )}
          {routing.ok && routing.value.status === "configured" && (
            <form action={sendTestAlertAction} className="mt-4 border-t pt-3">
              <button type="submit" className="rounded-md border px-3 py-1.5 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Send a test alert to the selected mailbox
              </button>
            </form>
          )}
        </Panel>

        <Panel title="Email activity" description="Counts since records began. Receipts and enquiry or volunteer emails are counted separately.">
          {!mail.ok ? (
            <Unavailable>Email activity could not be loaded.</Unavailable>
          ) : (
            <>
              <table className="w-full text-sm">
                <caption className="sr-only">Enquiry and volunteer emails by outcome</caption>
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th scope="col" className="pb-2 font-medium">Email</th>
                    <th scope="col" className="pb-2 font-medium">Queued</th>
                    <th scope="col" className="pb-2 font-medium">Accepted</th>
                    <th scope="col" className="pb-2 font-medium">Failed</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(NotificationKind).map((kind) => {
                    const counts = mail.value.notifications[kind];
                    return (
                      <tr key={kind} className="border-t">
                        <th scope="row" className="py-1.5 text-left font-normal">{KIND_LABELS[kind]}</th>
                        <td className="tabular-nums">{formatCount(counts.PENDING + counts.SENDING)}</td>
                        <td className="tabular-nums">{formatCount(counts.ACCEPTED)}</td>
                        <td className="tabular-nums">{formatCount(counts.FAILED)}</td>
                      </tr>
                    );
                  })}
                  <tr className="border-t">
                    <th scope="row" className="py-1.5 text-left font-normal">
                      <Link href="/admin/donations/receipts" className="underline">
                        Donation receipts
                      </Link>
                    </th>
                    <td className="tabular-nums">{formatCount(mail.value.receipts.pending)}</td>
                    <td className="tabular-nums">{formatCount(mail.value.receipts.sent)}</td>
                    <td className="tabular-nums">{formatCount(mail.value.receipts.failed)}</td>
                  </tr>
                </tbody>
              </table>
              <p className="mt-3 text-xs text-muted-foreground">
                Last accepted enquiry or volunteer email: {formatLagosDateTime(mail.value.lastAccepted)}. Last receipt sent: {formatLagosDateTime(mail.value.lastReceiptSent)}.
                {mail.value.overdue > 0 ? ` ${mail.value.overdue} queued email(s) are overdue, so the scheduler may not be running.` : ""}
              </p>
            </>
          )}
        </Panel>
      </div>

      <section aria-labelledby="failures-heading" className="mt-8">
        <h3 id="failures-heading" className="mb-3 text-lg font-semibold">
          Failed emails
        </h3>
        {!failures.ok ? (
          <Unavailable>Failed emails could not be loaded.</Unavailable>
        ) : failures.value.rows.length === 0 ? (
          <EmptyState>No enquiry or volunteer emails have failed.</EmptyState>
        ) : (
          <>
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Email</TableHead>
                    <TableHead scope="col">For</TableHead>
                    <TableHead scope="col">Attempts</TableHead>
                    <TableHead scope="col">Reason</TableHead>
                    <TableHead scope="col">Last tried</TableHead>
                    <TableHead scope="col">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {failures.value.rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>{KIND_LABELS[row.kind]}</TableCell>
                      <TableCell>
                        {row.enquiry ? (
                          <Link className="underline" href={`/admin/inbox/${row.enquiry.id}`}>
                            {row.enquiry.reference}
                          </Link>
                        ) : (
                          <Link className="underline" href="/admin/volunteers">
                            Volunteer application
                          </Link>
                        )}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {row.attempts} / {MAX_NOTIFICATION_ATTEMPTS}
                      </TableCell>
                      <TableCell className="text-xs">{row.lastErrorCode ?? "—"}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatLagosDateTime(row.updatedAt)}</TableCell>
                      <TableCell>
                        <form action={retryNotificationAction}>
                          <input type="hidden" name="deliveryId" value={row.id} />
                          <button type="submit" className="rounded-md border px-3 py-1 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                            Retry
                          </button>
                        </form>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <Pagination page={failures.value.page} pageCount={failures.value.pageCount} total={failures.value.total} hrefFor={(p) => (p > 1 ? `/admin/settings?page=${p}` : "/admin/settings")} noun="failed email" />
          </>
        )}
      </section>

      <section aria-labelledby="integrations-heading" className="mt-8">
        <h3 id="integrations-heading" className="mb-1 text-lg font-semibold">
          Services
        </h3>
        <p className="mb-3 text-sm text-muted-foreground">
          “Configured” means the settings are present. “Verified” needs evidence that the service worked, such as an accepted email.
        </p>
        {!integrations.ok ? (
          <Unavailable>Service status could not be loaded.</Unavailable>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {integrations.value.map((item) => (
              <li key={item.name} className="rounded-md border p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{item.name}</span>
                  <Badge variant="outline" className={READINESS_STYLE[item.readiness]}>
                    {item.readiness}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{item.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
