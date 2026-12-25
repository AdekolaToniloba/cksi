// app/api/hero/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { HomepageService } from "@/lib/db/homepage";
import { requireAdminAuthAPI } from "@/lib/auth-helpers";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdminAuthAPI();
  if (authError) return authError;

  try {
    const { id } = await params;
    const data = await request.json();
    const item = await HomepageService.updateHeroItem(id, data);
    return NextResponse.json({ success: true, data: item });
  } catch (error) {
    console.error("Failed to update hero item:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update hero item" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdminAuthAPI();
  if (authError) return authError;

  try {
    const { id } = await params;
    await HomepageService.deleteHeroItem(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete hero item:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete hero item" },
      { status: 500 }
    );
  }
}
