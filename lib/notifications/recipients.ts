// lib/notifications/recipients.ts
//
// Where staff alerts go. Approved addresses are deployment-managed in the
// server-only CKSI_NOTIFICATION_RECIPIENTS variable:
//
//   CKSI_NOTIFICATION_RECIPIENTS="office:office@example.org,programmes:programmes@example.org"
//
// Each entry is "label:address". The first entry is the primary mailbox, used
// until an admin picks another label in Settings. Settings stores only the
// label, never an address, so the browser can never add a destination.
import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/admin/actions";

export type Recipient = { label: string; address: string };

export type RecipientConfig = {
  recipients: Recipient[];
  primary: Recipient | null;
  /** Entries that were ignored, described without echoing the address. */
  problems: string[];
};

const LABEL = /^[a-z0-9][a-z0-9-]{0,31}$/;
const email = z.string().email().max(254);

export function parseRecipientConfig(raw: string | undefined = process.env.CKSI_NOTIFICATION_RECIPIENTS): RecipientConfig {
  const recipients: Recipient[] = [];
  const problems: string[] = [];
  for (const [index, entry] of (raw ?? "").split(",").map((e) => e.trim()).filter(Boolean).entries()) {
    const separator = entry.indexOf(":");
    const label = separator > 0 ? entry.slice(0, separator).trim().toLowerCase() : "";
    const address = separator > 0 ? entry.slice(separator + 1).trim() : "";
    if (!LABEL.test(label)) problems.push(`Entry ${index + 1} has no valid label`);
    else if (!email.safeParse(address).success) problems.push(`Entry ${index + 1} (${label}) has no valid address`);
    else if (recipients.some((r) => r.label === label)) problems.push(`Label "${label}" appears more than once`);
    else recipients.push({ label, address });
  }
  return { recipients, primary: recipients[0] ?? null, problems };
}

export type AlertRouting =
  | { status: "configured"; recipient: Recipient; selectedBy: "preference" | "primary"; staleSelection: boolean }
  | { status: "not_configured" };

/** The approved mailbox that staff alerts go to right now. */
export async function resolveAlertRouting(config: RecipientConfig = parseRecipientConfig()): Promise<AlertRouting> {
  if (!config.primary) return { status: "not_configured" };
  const preference = await prisma.notificationPreference.findUnique({ where: { id: "default" } });
  const chosen = preference ? config.recipients.find((r) => r.label === preference.recipientLabel) : undefined;
  if (chosen) return { status: "configured", recipient: chosen, selectedBy: "preference", staleSelection: false };
  // A label removed from configuration falls back to the primary mailbox.
  return { status: "configured", recipient: config.primary, selectedBy: "primary", staleSelection: Boolean(preference) };
}

export type SelectOutcome = "updated" | "unchanged" | "unknown_label";

/** Selects an approved label for staff alerts. Validated on the server and audited. */
export async function selectAlertRecipient(
  label: string,
  actorId: string,
  config: RecipientConfig = parseRecipientConfig()
): Promise<SelectOutcome> {
  if (!config.recipients.some((r) => r.label === label)) return "unknown_label";
  return prisma.$transaction(async (tx) => {
    const current = await tx.notificationPreference.findUnique({ where: { id: "default" } });
    if (current?.recipientLabel === label) return "unchanged";
    await tx.notificationPreference.upsert({
      where: { id: "default" },
      create: { id: "default", recipientLabel: label, changedById: actorId },
      update: { recipientLabel: label, changedById: actorId, changedAt: new Date() },
    });
    await recordAudit(
      {
        actorId,
        action: "settings.alert_recipient.changed",
        targetType: "NotificationPreference",
        targetId: "default",
        details: { from: current?.recipientLabel ?? null, to: label },
      },
      tx
    );
    return "updated";
  });
}

