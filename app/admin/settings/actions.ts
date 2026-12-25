"use server";
// Server actions for Settings. Each action checks the caller itself; every
// change is validated on the server and audited.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminForAction } from "@/lib/admin/actions";
import { selectAlertRecipient } from "@/lib/notifications/recipients";
import { retryFailedNotification, sendTestAlert } from "@/lib/admin/operations";
import { runAfterResponse } from "@/lib/jobs/schedule";
import { processNotifications } from "@/lib/notifications/worker";

export async function selectAlertRecipientAction(formData: FormData): Promise<void> {
  const access = await requireAdminForAction();
  if (!access.ok) redirect("/admin/login");
  const label = formData.get("label");
  if (typeof label !== "string" || label.length === 0 || label.length > 32) redirect("/admin/settings?notice=invalid");
  const outcome = await selectAlertRecipient(label, access.admin.id);
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?notice=${outcome === "unknown_label" ? "invalid" : `recipient_${outcome}`}`);
}

export async function retryNotificationAction(formData: FormData): Promise<void> {
  const access = await requireAdminForAction();
  if (!access.ok) redirect("/admin/login");
  const id = formData.get("deliveryId");
  if (typeof id !== "string" || id.length === 0 || id.length > 64) redirect("/admin/settings?notice=invalid");
  const outcome = await retryFailedNotification(id, access.admin.id);
  if (outcome === "requeued") runAfterResponse("send-notifications", () => processNotifications({ limit: 4 }));
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?notice=retry_${outcome}`);
}

export async function sendTestAlertAction(): Promise<void> {
  const access = await requireAdminForAction();
  if (!access.ok) redirect("/admin/login");
  const outcome = await sendTestAlert(access.admin.id);
  redirect(outcome.ok ? "/admin/settings?notice=test_sent" : `/admin/settings?notice=test_failed&code=${encodeURIComponent(outcome.code)}`);
}
