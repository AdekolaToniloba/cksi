// lib/gallery.ts
// Gallery types and cached readers for the public gallery pages. Components
// import only the types; the readers run on the server.

import { cache } from "react";
import { unstable_cache } from "next/cache";
import { readPublishedGalleryEvent, readPublishedGalleryEvents } from "@/lib/gallery-data";

export type GalleryMediaItem = {
  id: string;
  title: string | null;
  description: string | null;
  mediaUrl: string;
  mediaType: "IMAGE" | "VIDEO";
  width: number | null;
  height: number | null;
  duration: number | null;
  orderIndex: number;
};

export type GalleryEvent = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  category: string;
  location: string | null;
  eventDate: string | null;
  coverImage: string | null;
  mediaCount: number;
  imageCount: number;
  videoCount: number;
  featuredMedia: GalleryMediaItem[];
};

export type GalleryEventDetail = GalleryEvent & {
  mediaItems: (GalleryMediaItem & {
    fileSize: number | null;
    mimeType: string | null;
    createdAt: string;
  })[];
  createdAt: string;
};

const GALLERY_REVALIDATE_SECONDS = 60;

/**
 * Published gallery events, read from the database through the shared server
 * function (no HTTP request to this site). Successful reads are cached for 60
 * seconds; a database failure throws so pages can say the albums are
 * unavailable instead of showing none.
 */
export const getGalleryEvents = cache(async (): Promise<GalleryEvent[]> => {
  return unstable_cache(readPublishedGalleryEvents, ["gallery-events-v2"], { revalidate: GALLERY_REVALIDATE_SECONDS })();
});

/**
 * One published gallery event for /gallery/[slug]. Null means no published
 * event has this slug; a database failure throws (shown as an error, not 404).
 */
export const getGalleryEvent = cache(async (slug: string): Promise<GalleryEventDetail | null> => {
  return unstable_cache(() => readPublishedGalleryEvent(slug), ["gallery-event-v2", slug], { revalidate: GALLERY_REVALIDATE_SECONDS })();
});

/**
 * Format a raw category string (e.g. "HEALTH_CARE") for display.
 * Returns "Health Care".
 */
export function formatCategory(category: string): string {
  return category
    .split("_")
    .map(
      (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join(" ");
}

/**
 * Best cover for a list entry (featuredMedia) or a detail record (mediaItems).
 * The readers already drop a cover that points at hidden media; this falls
 * back to the first published image and returns null when there is none.
 */
export function getEventCoverImage(
  event: Pick<GalleryEvent, "coverImage"> & { featuredMedia?: GalleryMediaItem[]; mediaItems?: GalleryMediaItem[] },
): string | null {
  if (event.coverImage) return event.coverImage;
  const firstImage = [...(event.featuredMedia ?? []), ...(event.mediaItems ?? [])].find((m) => m.mediaType === "IMAGE");
  return firstImage?.mediaUrl ?? null;
}
