// app/admin/inbox/page.tsx
//
// Inbox: contact and partnership enquiries saved in PostgreSQL, newest first.
// Opens on outstanding work (New and In progress); filters live in the URL.
import Link from "next/link";
import { EnquiryTopic } from "@prisma/client";
import { requireAdminAuth } from "@/lib/auth-helpers";
import { settle } from "@/lib/admin/settle";
import { clampPage } from "@/lib/admin/donation-reporting";
import { formatLagosDateTime } from "@/lib/admin/time";
import { STATUS_LABELS, TOPIC_LABELS, inboxSearchParams, inboxStartDate, listEnquiries, parseInboxFilter, type InboxFilter } from "@/lib/admin/inbox";
import { getContactIntakeMode } from "@/lib/enquiries/intake";
import { AdminPageHeader, EmptyState, Notice, Pagination, TabLinks, Unavailable } from "@/components/admin/admin-ui";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const dynamic = "force-dynamic";

type Query = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? null;

const NOTICES: Record<string, string> = {
  invalid: "That request was not valid.",
  missing: "That enquiry no longer exists.",
};

export default async function AdminInboxPage({ searchParams }: { searchParams: Promise<Query> }) {
  await requireAdminAuth();
  const query = await searchParams;
  const { filter, invalid } = parseInboxFilter((key) => first(query[key]));
  const page = clampPage(first(query.page));
  const notice = NOTICES[first(query.notice) ?? ""];
  const [result, started] = await Promise.all([
    settle("inbox.list", () => listEnquiries(filter, page)),
    settle("inbox.start", () => inboxStartDate()),
  ]);
  const mode = getContactIntakeMode();
  const hrefFor = (target: number) => {
    const search = inboxSearchParams(filter, target).toString();
    return search ? `/admin/inbox?${search}` : "/admin/inbox";
  };
  const statusTab = (status: InboxFilter["status"], label: string) => {
    const search = inboxSearchParams({ ...filter, status }).toString();
    return { href: search ? `/admin/inbox?${search}` : "/admin/inbox", label, active: filter.status === status };
  };

  return (
    <div>
      <AdminPageHeader
        title="Inbox"
        description="Messages from the contact and partnership forms. Reply from your own email; then record the follow-up here."
      />
      {notice && <Notice kind="error">{notice}</Notice>}
      {invalid && <Notice kind="error">Some filters were not valid and have been ignored.</Notice>}
      {mode === "sheets" && (
        <div className="mb-4">
          <Unavailable>
            Contact and partnership forms still send to Google Sheets. Messages appear here once CONTACT_INTAKE_MODE=inbox is set. See Settings.
          </Unavailable>
        </div>
      )}
      <p className="mb-4 text-sm text-muted-foreground">
        {started.ok && started.value
          ? `Inbox records start on ${formatLagosDateTime(started.value)}. Earlier messages remain in the Google Sheet.`
          : "No messages have been saved to the inbox yet. Earlier messages remain in the Google Sheet."}
      </p>

      <TabLinks
        label="Enquiry status"
        tabs={[statusTab("open", "Needs a response"), statusTab("NEW", "New"), statusTab("IN_PROGRESS", "In progress"), statusTab("RESOLVED", "Resolved"), statusTab("all", "All")]}
      />

      <form method="get" action="/admin/inbox" aria-label="Filter enquiries" className="mb-6 flex flex-wrap items-end gap-3 rounded-md border p-4">
        {filter.status !== "open" && <input type="hidden" name="status" value={filter.status} />}
        <label className="flex flex-col gap-1 text-sm">
          Topic
          <select name="topic" defaultValue={filter.topic ?? "all"} className="h-9 rounded-md border bg-background px-2 text-sm">
            <option value="all">All topics</option>
            {Object.values(EnquiryTopic).map((topic) => (
              <option key={topic} value={topic}>
                {TOPIC_LABELS[topic]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          From
          <input type="date" name="from" defaultValue={filter.from} className="h-9 rounded-md border bg-background px-2 text-sm" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          To
          <input type="date" name="to" defaultValue={filter.to} className="h-9 rounded-md border bg-background px-2 text-sm" />
        </label>
        <button type="submit" className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Apply
        </button>
        <Link href="/admin/inbox" className="h-9 px-2 text-sm leading-9 underline">
          Clear
        </Link>
      </form>

      {!result.ok ? (
        <Unavailable>The inbox could not be loaded. Saved messages are safe; try again shortly.</Unavailable>
      ) : result.value.rows.length === 0 ? (
        <EmptyState>{filter.status === "open" ? "Nothing needs a response right now." : "No messages match these filters."}</EmptyState>
      ) : (
        <>
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Received</TableHead>
                  <TableHead scope="col">From</TableHead>
                  <TableHead scope="col">Topic</TableHead>
                  <TableHead scope="col">Status</TableHead>
                  <TableHead scope="col">Mail</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.value.rows.map((row) => {
                  const failed = row.notifications.some((n) => n.state === "FAILED");
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="whitespace-nowrap">{formatLagosDateTime(row.createdAt)}</TableCell>
                      <TableCell>
                        <Link href={`/admin/inbox/${row.id}`} className="font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                          {row.firstName} {row.lastName}
                        </Link>
                        <span className="block font-mono text-xs text-muted-foreground">{row.reference}</span>
                      </TableCell>
                      <TableCell>
                        {TOPIC_LABELS[row.topic]}
                        {row.source === "PARTNERSHIP_FORM" && <span className="block text-xs text-muted-foreground">Partnership form</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant={row.status === "NEW" ? "default" : row.status === "IN_PROGRESS" ? "secondary" : "outline"}>{STATUS_LABELS[row.status]}</Badge>
                      </TableCell>
                      <TableCell className="text-xs">{failed ? <span className="text-red-700">Email failed</span> : "—"}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <Pagination page={result.value.page} pageCount={result.value.pageCount} total={result.value.total} hrefFor={hrefFor} noun="message" />
        </>
      )}
    </div>
  );
}
