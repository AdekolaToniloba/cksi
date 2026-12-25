// app/admin/inbox/[id]/page.tsx
//
// One enquiry: contact details, the message, delivery status of its emails and
// manual follow-up status. Replying happens in the staff member's own mail client.
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminAuth } from "@/lib/auth-helpers";
import { formatLagosDateTime } from "@/lib/admin/time";
import { STATUS_LABELS, TOPIC_LABELS, getEnquiry } from "@/lib/admin/inbox";
import { KIND_LABELS } from "@/lib/admin/operations";
import { humanize } from "@/lib/admin/format";
import { AdminPageHeader, Notice, Panel } from "@/components/admin/admin-ui";
import { Badge } from "@/components/ui/badge";
import { setEnquiryStatusAction } from "../actions";

export const dynamic = "force-dynamic";

const NOTICES: Record<string, { kind: "ok" | "error"; text: string }> = {
  updated: { kind: "ok", text: "Status updated." },
  unchanged: { kind: "ok", text: "The status was already set." },
  invalid: { kind: "error", text: "That request was not valid." },
};

const DELIVERY_LABELS: Record<string, string> = {
  PENDING: "Queued",
  SENDING: "Sending",
  ACCEPTED: "Accepted by mail server",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

export default async function EnquiryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  await requireAdminAuth();
  const { id } = await params;
  const rawNotice = (await searchParams).notice;
  const notice = NOTICES[(Array.isArray(rawNotice) ? rawNotice[0] : rawNotice) ?? ""];
  const enquiry = await getEnquiry(id);
  if (!enquiry) notFound();

  const mailto = `mailto:${enquiry.email}?subject=${encodeURIComponent(`Re: your message to CKSI (${enquiry.reference})`)}`;
  const actions: { status: "NEW" | "IN_PROGRESS" | "RESOLVED"; label: string }[] =
    enquiry.status === "NEW"
      ? [
          { status: "IN_PROGRESS", label: "Mark in progress" },
          { status: "RESOLVED", label: "Resolve" },
        ]
      : enquiry.status === "IN_PROGRESS"
        ? [{ status: "RESOLVED", label: "Resolve" }]
        : [{ status: "IN_PROGRESS", label: "Reopen" }];

  return (
    <div>
      <p className="mb-2 text-sm">
        <Link href="/admin/inbox" className="underline">
          ← Back to Inbox
        </Link>
      </p>
      <AdminPageHeader title={`${enquiry.firstName} ${enquiry.lastName}`} description={`${TOPIC_LABELS[enquiry.topic]} · ${enquiry.reference}`} />
      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Message" className="lg:col-span-2">
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{enquiry.message}</p>
          <p className="mt-4 text-xs text-muted-foreground">
            Received {formatLagosDateTime(enquiry.createdAt)} through the {enquiry.source === "PARTNERSHIP_FORM" ? "partnership" : "contact"} form.
          </p>
        </Panel>

        <div className="space-y-4">
          <Panel title="Follow-up">
            <p className="mb-3 flex items-center gap-2 text-sm">
              Status <Badge variant={enquiry.status === "RESOLVED" ? "outline" : "default"}>{STATUS_LABELS[enquiry.status]}</Badge>
            </p>
            {enquiry.resolvedAt && <p className="mb-3 text-xs text-muted-foreground">Resolved {formatLagosDateTime(enquiry.resolvedAt)}</p>}
            <a
              href={mailto}
              className="mb-3 inline-flex w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Reply by email
            </a>
            <div className="flex flex-wrap gap-2">
              {actions.map((action) => (
                <form key={action.status} action={setEnquiryStatusAction}>
                  <input type="hidden" name="enquiryId" value={enquiry.id} />
                  <input type="hidden" name="status" value={action.status} />
                  <button type="submit" className="rounded-md border px-3 py-1.5 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {action.label}
                  </button>
                </form>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Opening your email app does not record a reply. Update the status once you have responded.</p>
          </Panel>

          <Panel title="Contact details">
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Email</dt>
                <dd className="break-all">{enquiry.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Phone</dt>
                <dd>{enquiry.phone || "Not given"}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Emails" description="“Accepted” means the mail server took the message, not that it reached the inbox.">
            <ul className="space-y-2 text-sm">
              {enquiry.notifications.map((n) => (
                <li key={n.id}>
                  <span className="block font-medium">{KIND_LABELS[n.kind]}</span>
                  <span className={n.state === "FAILED" ? "text-red-700" : "text-muted-foreground"}>
                    {DELIVERY_LABELS[n.state] ?? humanize(n.state)}
                    {n.acceptedAt ? `, ${formatLagosDateTime(n.acceptedAt)}` : ""}
                    {n.lastErrorCode && n.state !== "ACCEPTED" ? ` (${n.lastErrorCode})` : ""}
                  </span>
                </li>
              ))}
            </ul>
            {enquiry.notifications.some((n) => n.state === "FAILED") && (
              <p className="mt-3 text-xs">
                You can still reply directly. Failed emails can be retried in{" "}
                <Link href="/admin/settings" className="underline">
                  Settings
                </Link>
                .
              </p>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
