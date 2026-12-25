// app/api/gallery/events/[slug]/route.ts
// Public JSON for one published gallery event. 404 means no published event
// has this slug; 500 means the source is unavailable.
import { NextRequest, NextResponse } from "next/server";
import { readPublishedGalleryEvent } from "@/lib/gallery-data";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const event = await readPublishedGalleryEvent(slug);
    if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });
    return NextResponse.json({ event });
  } catch (error) {
    console.error("Error fetching public gallery event:", error);
    return NextResponse.json({ error: "Failed to fetch gallery event" }, { status: 500 });
  }
}
