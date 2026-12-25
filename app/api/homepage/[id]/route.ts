// app/api/homepage/[id]/route.ts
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
    const content = await HomepageService.updateContent(id, data);
    return NextResponse.json({ success: true, data: content });
  } catch (error) {
    console.error("Failed to update homepage content:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update content" },
      { status: 500 }
    );
  }
}
