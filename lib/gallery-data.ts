// lib/gallery-data.ts
//
// Shared server reads for published database gallery events. The public pages
// (through lib/gallery.ts) and the public JSON routes use these, so the site no
// longer fetches its own API over HTTP. A database failure throws: callers must
// show it as unavailable, never as "no events" or "event not found".
import "server-only";
import type { MediaType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { GalleryEvent, GalleryEventDetail, GalleryMediaItem } from "@/lib/gallery";

type CountRow = { eventId: string; mediaType: MediaType; _count: { _all: number } };

export type MediaCounts = { mediaCount: number; imageCount: number; videoCount: number };

/** Published media counted by type, independently of any preview image. */
export function countsByEvent(rows: CountRow[]): Map<string, MediaCounts> {
  const counts = new Map<string, MediaCounts>();
  for (const row of rows) {
    const entry = counts.get(row.eventId) ?? { mediaCount: 0, imageCount: 0, videoCount: 0 };
    entry.mediaCount += row._count._all;
    if (row.mediaType === "IMAGE") entry.imageCount += row._count._all;
    if (row.mediaType === "VIDEO") entry.videoCount += row._count._all;
    counts.set(row.eventId, entry);
  }
  return counts;
}

/**
 * The event's own cover unless it points at media that has been hidden;
 * otherwise the first published image; otherwise no cover.
 */
export function resolveCover(
  coverImage: string | null,
  publishedImages: { mediaUrl: string }[],
  hiddenUrls: ReadonlySet<string>,
): string | null {
  const own = coverImage?.trim();
  if (own && !hiddenUrls.has(own)) return own;
  return publishedImages[0]?.mediaUrl ?? null;
}

async function hiddenCoverUrls(events: { id: string; coverImage: string | null }[]): Promise<Map<string, Set<string>>> {
  const withCover = events.filter((event) => event.coverImage?.trim());
  const hidden = new Map<string, Set<string>>();
  if (withCover.length === 0) return hidden;
  const rows = await prisma.galleryMedia.findMany({
    where: {
      isPublished: false,
      eventId: { in: withCover.map((event) => event.id) },
      mediaUrl: { in: withCover.map((event) => event.coverImage!.trim()) },
    },
    select: { eventId: true, mediaUrl: true },
  });
  for (const row of rows) {
    const set = hidden.get(row.eventId) ?? new Set<string>();
    set.add(row.mediaUrl);
    hidden.set(row.eventId, set);
  }
  return hidden;
}

const EMPTY = new Set<string>();

export async function readPublishedGalleryEvents(): Promise<GalleryEvent[]> {
  const events = await prisma.galleryEvent.findMany({
    where: { isPublished: true },
    // Same order as before this module existed (PostgreSQL puts undated events first).
    orderBy: [{ eventDate: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      category: true,
      location: true,
      eventDate: true,
      coverImage: true,
      mediaItems: {
        where: { isPublished: true, mediaType: "IMAGE" },
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        take: 1,
        select: { id: true, title: true, description: true, mediaUrl: true, mediaType: true, width: true, height: true, duration: true, orderIndex: true },
      },
    },
  });
  if (events.length === 0) return [];

  const ids = events.map((event) => event.id);
  const [countRows, hidden] = await Promise.all([
    prisma.galleryMedia.groupBy({
      by: ["eventId", "mediaType"],
      where: { isPublished: true, eventId: { in: ids } },
      _count: { _all: true },
    }),
    hiddenCoverUrls(events),
  ]);
  const counts = countsByEvent(countRows as CountRow[]);

  return events.map((event) => {
    const featuredMedia: GalleryMediaItem[] = event.mediaItems;
    return {
      id: event.id,
      title: event.title,
      slug: event.slug,
      description: event.description,
      category: event.category,
      location: event.location,
      eventDate: event.eventDate?.toISOString() ?? null,
      coverImage: resolveCover(event.coverImage, featuredMedia, hidden.get(event.id) ?? EMPTY),
      ...(counts.get(event.id) ?? { mediaCount: 0, imageCount: 0, videoCount: 0 }),
      featuredMedia,
    };
  });
}

/** Null only when no published event has this slug. */
export async function readPublishedGalleryEvent(slug: string): Promise<GalleryEventDetail | null> {
  const event = await prisma.galleryEvent.findFirst({
    where: { slug, isPublished: true },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      category: true,
      location: true,
      eventDate: true,
      coverImage: true,
      createdAt: true,
      mediaItems: {
        where: { isPublished: true },
        orderBy: [{ orderIndex: "asc" }, { createdAt: "desc" }],
        select: {
          id: true, title: true, description: true, mediaUrl: true, mediaType: true, fileSize: true,
          mimeType: true, width: true, height: true, duration: true, orderIndex: true, createdAt: true,
        },
      },
    },
  });
  if (!event) return null;

  const hidden = (await hiddenCoverUrls([event])).get(event.id) ?? EMPTY;
  const mediaItems = event.mediaItems.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() }));
  const images = mediaItems.filter((item) => item.mediaType === "IMAGE");
  return {
    id: event.id,
    title: event.title,
    slug: event.slug,
    description: event.description,
    category: event.category,
    location: event.location,
    eventDate: event.eventDate?.toISOString() ?? null,
    coverImage: resolveCover(event.coverImage, images, hidden),
    createdAt: event.createdAt.toISOString(),
    mediaCount: mediaItems.length,
    imageCount: images.length,
    videoCount: mediaItems.length - images.length,
    featuredMedia: images.slice(0, 1),
    mediaItems,
  };
}
