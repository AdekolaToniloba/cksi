// app/api/gallery/events/route.ts
// Public JSON list of published gallery events. Same shape as before; counts
// now cover every published image and video, not just the preview image.
import { NextResponse } from "next/server";
import { readPublishedGalleryEvents } from "@/lib/gallery-data";

export const revalidate = 60;

export async function GET() {
  try {
    return NextResponse.json({ events: await readPublishedGalleryEvents() });
  } catch (error) {
    console.error("Error fetching public gallery events:", error);
    return NextResponse.json({ error: "Failed to fetch gallery events" }, { status: 500 });
  }
}
