"use server";
// Server actions for the Inbox. Each action checks the caller itself.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { EnquiryStatus } from "@prisma/client";
import { requireAdminForAction } from "@/lib/admin/actions";
import { setEnquiryStatus } from "@/lib/admin/inbox";

export async function setEnquiryStatusAction(formData: FormData): Promise<void> {
  const access = await requireAdminForAction();
  if (!access.ok) redirect("/admin/login");

  const id = formData.get("enquiryId");
  const status = formData.get("status");
  if (typeof id !== "string" || id.length === 0 || id.length > 64) redirect("/admin/inbox?notice=invalid");
  if (typeof status !== "string" || !(Object.values(EnquiryStatus) as string[]).includes(status)) {
    redirect(`/admin/inbox/${encodeURIComponent(id)}?notice=invalid`);
  }

  const outcome = await setEnquiryStatus(id, status as EnquiryStatus, access.admin.id);
  if (outcome === "not_found") redirect("/admin/inbox?notice=missing");
  revalidatePath("/admin/inbox");
  revalidatePath("/admin");
  redirect(`/admin/inbox/${encodeURIComponent(id)}?notice=${outcome}`);
}
