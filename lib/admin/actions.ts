// lib/admin/actions.ts
//
// Shared guard and audit helper for admin server actions. A server action is a
// public POST endpoint, so each one must check the caller itself, using the same
// database-backed role check as requireAdminAuthAPI().
import "server-only";
import type { Prisma } from "@prisma/client";
import { checkAdmin, type CurrentAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/monitoring/logger";

export type ActionResult = { ok: true; message: string } | { ok: false; message: string };

export type AdminActionAccess =
  | { ok: true; admin: CurrentAdmin }
  | { ok: false; status: 401 | 403; result: ActionResult };

export async function requireAdminForAction(): Promise<AdminActionAccess> {
  const access = await checkAdmin();
  if (access.status === "admin") return { ok: true, admin: access.admin };

  const status = access.status === "anonymous" ? 401 : 403;
  logger.warn("Admin action rejected", { status });
  return {
    ok: false,
    status,
    result: { ok: false, message: status === 401 ? "Please sign in again." : "Admin access required." },
  };
}

type AuditClient = Pick<Prisma.TransactionClient, "adminAuditEvent">;

export type AuditInput = {
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  /** Safe summary only: no secrets, message bodies or unnecessary personal data. */
  details?: Prisma.InputJsonValue;
};

/** Appends an audit event. Pass the transaction client when the change is transactional. */
export function recordAudit(input: AuditInput, client: AuditClient = prisma) {
  return client.adminAuditEvent.create({ data: input });
}
