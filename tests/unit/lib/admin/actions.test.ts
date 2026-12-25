import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  receiptDelivery: { count: vi.fn() },
  volunteer: { count: vi.fn() },
  transferNotification: { count: vi.fn() },
  paymentAttempt: { count: vi.fn() },
  enquiry: { count: vi.fn() },
  notificationDelivery: { count: vi.fn() },
}));
const requeue = vi.hoisted(() => vi.fn());

vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("@/lib/admin/receipts", () => ({ requeueFailedReceipt: requeue }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT:${to}`);
  }),
}));

import { requireAdminForAction } from "@/lib/admin/actions";
import { loadAttention } from "@/lib/admin/overview";
import { retryReceiptAction } from "@/app/admin/donations/receipts/actions";
import { adminSession, anonymousSession, mockCurrentRole, mockSession, userSession } from "@/tests/helpers/auth";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("admin server action guard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects anonymous callers with 401", async () => {
    mockSession(anonymousSession);
    expect(await requireAdminForAction()).toMatchObject({ ok: false, status: 401 });
  });

  it("rejects signed-in non-admins with 403", async () => {
    mockSession(userSession);
    mockCurrentRole(prismaMock.user.findUnique, "USER", userSession);
    expect(await requireAdminForAction()).toMatchObject({ ok: false, status: 403 });
  });

  it("rejects an admin whose role was revoked", async () => {
    mockSession(adminSession);
    mockCurrentRole(prismaMock.user.findUnique, "USER");
    expect(await requireAdminForAction()).toMatchObject({ ok: false, status: 403 });
  });

  it("allows a current admin", async () => {
    mockSession(adminSession);
    mockCurrentRole(prismaMock.user.findUnique, "ADMIN");
    expect(await requireAdminForAction()).toMatchObject({ ok: true, admin: { id: adminSession.user.id } });
  });
});

describe("retryReceiptAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    ["anonymous", anonymousSession, null],
    ["non-admin", userSession, "USER"],
  ] as const)("does nothing for %s callers", async (_label, session, role) => {
    mockSession(session);
    if (role) mockCurrentRole(prismaMock.user.findUnique, role, userSession);
    await expect(retryReceiptAction(form({ receiptId: "r_1" }))).rejects.toThrow("REDIRECT:/admin/login");
    expect(requeue).not.toHaveBeenCalled();
  });

  it("rejects a missing receipt id", async () => {
    mockSession(adminSession);
    mockCurrentRole(prismaMock.user.findUnique, "ADMIN");
    await expect(retryReceiptAction(form({}))).rejects.toThrow("REDIRECT:/admin/donations/receipts?notice=invalid");
    expect(requeue).not.toHaveBeenCalled();
  });

  it("re-queues for an admin and reports the outcome", async () => {
    mockSession(adminSession);
    mockCurrentRole(prismaMock.user.findUnique, "ADMIN");
    requeue.mockResolvedValue("requeued");
    await expect(retryReceiptAction(form({ receiptId: "r_1" }))).rejects.toThrow("notice=requeued");
    expect(requeue).toHaveBeenCalledWith("r_1", adminSession.user.id);
  });
});

describe("overview attention counts", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reports a failed count as unavailable, never zero, and keeps the others", async () => {
    prismaMock.enquiry.count.mockResolvedValue(5);
    prismaMock.notificationDelivery.count.mockResolvedValue(1);
    prismaMock.volunteer.count.mockResolvedValue(3);
    prismaMock.transferNotification.count.mockRejectedValue(new Error("timeout"));
    prismaMock.paymentAttempt.count.mockResolvedValue(0);
    prismaMock.receiptDelivery.count.mockResolvedValue(2);

    const items = await loadAttention();

    expect(items.map((item) => [item.key, item.count])).toEqual([
      ["enquiries", 5],
      ["volunteers", 3],
      ["transfers", null],
      ["payment-review", 0],
      ["receipts", 2],
      ["notifications", 1],
    ]);
    expect(items.find((item) => item.key === "payment-review")?.href).toBe("/admin/donations?review=1");
  });
});
