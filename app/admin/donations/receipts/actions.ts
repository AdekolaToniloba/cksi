"use server";
// Server actions for Donations → Receipts. Each action checks the caller itself.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminForAction } from "@/lib/admin/actions";
import { requeueFailedReceipt } from "@/lib/admin/receipts";
import { runAfterResponse } from "@/lib/jobs/schedule";
import { sendPendingReceipts } from "@/lib/receipts/sender";

export async function retryReceiptAction(formData: FormData): Promise<void> {
  const access = await requireAdminForAction();
  if (!access.ok) redirect("/admin/login");

  const receiptId = formData.get("receiptId");
  if (typeof receiptId !== "string" || receiptId.length === 0 || receiptId.length > 64) {
    redirect("/admin/donations/receipts?notice=invalid");
  }

  const outcome = await requeueFailedReceipt(receiptId, access.admin.id);
  if (outcome === "requeued") {
    runAfterResponse("send-receipts", () => sendPendingReceipts({ limit: 5 }));
  }
  revalidatePath("/admin/donations/receipts");
  redirect(`/admin/donations/receipts?status=FAILED&notice=${outcome}`);
}
