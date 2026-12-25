// app/api/admin/donations/transfers/route.ts
//
// Lists donors' "I've made a transfer" notices for statement reconciliation.
import { NextRequest, NextResponse } from "next/server";
import { TransferNotificationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminAuthAPI } from "@/lib/auth-helpers";
import { boundedIntParam, enumParam } from "@/lib/validations/query";
import { minorToMajorString } from "@/lib/money";

export async function GET(request: NextRequest) {
  const authError = await requireAdminAuthAPI();
  if (authError) return authError;

  const { searchParams } = new URL(request.url);
  const status =
    enumParam(searchParams.get("status"), Object.values(TransferNotificationStatus)) ?? "UNVERIFIED";
  const page = boundedIntParam(searchParams.get("page"), { fallback: 1, min: 1, max: 10_000 });
  const pageSize = 50;

  const [notifications, total] = await Promise.all([
    prisma.transferNotification.findMany({
      where: { status },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.transferNotification.count({ where: { status } }),
  ]);

  return NextResponse.json({
    success: true,
    data: notifications.map((notification) => ({
      id: notification.id,
      amount: minorToMajorString(notification.amountMinor),
      currency: notification.currency,
      transferDate: notification.transferDate.toISOString().slice(0, 10),
      senderName: notification.senderName,
      email: notification.email,
      status: notification.status,
      reviewNote: notification.reviewNote,
      createdAt: notification.createdAt.toISOString(),
    })),
    meta: { status, page, pageSize, total },
  });
}
