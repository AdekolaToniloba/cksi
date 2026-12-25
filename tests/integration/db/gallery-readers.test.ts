import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: <T extends (...args: never[]) => unknown>(callback: T) => callback }));

import { prisma } from "@/lib/prisma";
import { readPublishedGalleryEvent, readPublishedGalleryEvents } from "@/lib/gallery-data";
import { getEventCoverImage, getGalleryEvent } from "@/lib/gallery";
import { GET as listRoute } from "@/app/api/gallery/events/route";
import { GET as detailRoute } from "@/app/api/gallery/events/[slug]/route";
import { createRouteRequest } from "@/tests/helpers/routes";

// Real PostgreSQL. Media URLs are synthetic and never fetched.
const hasTestDatabase = Boolean(process.env.TEST_DATABASE_URL);
const RUN = randomUUID().replace(/-/g, "").slice(0, 8);
const slug = (name: string) => `${name}-${RUN}`;
const url = (name: string) => `https://media.example.test/${RUN}/${name}.jpg`;

describe.skipIf(!hasTestDatabase)("published gallery readers (real database)", { timeout: 30_000 }, () => {
  beforeAll(async () => {
    // 12 published images, 2 published videos, 1 hidden image used as the stored cover.
    await prisma.galleryEvent.create({
      data: {
        title: "Testing day", slug: slug("testing-day"), category: "HEALTH", eventDate: new Date("2003-05-25T09:00:00Z"),
        coverImage: url("hidden"),
        mediaItems: {
          create: [
            ...Array.from({ length: 12 }, (_, i) => ({ mediaUrl: url(`photo-${i}`), mediaType: "IMAGE" as const, orderIndex: i + 1 })),
            { mediaUrl: `https://media.example.test/${RUN}/film-1.mp4`, mediaType: "VIDEO" as const, orderIndex: 20 },
            { mediaUrl: `https://media.example.test/${RUN}/film-2.mp4`, mediaType: "VIDEO" as const, orderIndex: 21 },
            { mediaUrl: url("hidden"), mediaType: "IMAGE" as const, orderIndex: 0, isPublished: false },
          ],
        },
      },
    });
    // Video only: no image can be a cover.
    await prisma.galleryEvent.create({
      data: {
        title: "Film night", slug: slug("film-night"), category: "EVENTS",
        mediaItems: { create: [{ mediaUrl: `https://media.example.test/${RUN}/only.mp4`, mediaType: "VIDEO" }] },
      },
    });
    // Its own published cover is kept.
    await prisma.galleryEvent.create({
      data: {
        title: "Walk", slug: slug("walk"), category: "ADVOCACY", coverImage: url("cover"),
        mediaItems: { create: [{ mediaUrl: url("walk-1"), mediaType: "IMAGE" }] },
      },
    });
    await prisma.galleryEvent.create({ data: { title: "Draft", slug: slug("draft"), category: "EVENTS", isPublished: false } });
  });

  afterAll(async () => {
    await prisma.galleryEvent.deleteMany({ where: { slug: { endsWith: `-${RUN}` } } });
    await prisma.$disconnect();
  });

  it("counts every published image and video, not the single preview image", async () => {
    const events = (await readPublishedGalleryEvents()).filter((event) => event.slug.endsWith(`-${RUN}`));
    const testing = events.find((event) => event.slug === slug("testing-day"))!;
    expect(testing).toMatchObject({ mediaCount: 14, imageCount: 12, videoCount: 2 });
    expect(testing.featuredMedia).toHaveLength(1);
    expect(events.find((event) => event.slug === slug("film-night"))).toMatchObject({ mediaCount: 1, imageCount: 0, videoCount: 1 });
    expect(events.map((event) => event.slug)).not.toContain(slug("draft"));
  });

  it("never reuses hidden media as a cover and supports list, detail and no-cover records", async () => {
    const events = await readPublishedGalleryEvents();
    const bySlug = (name: string) => events.find((event) => event.slug === slug(name))!;
    expect(bySlug("testing-day").coverImage).toBe(url("photo-0"));
    expect(bySlug("walk").coverImage).toBe(url("cover"));
    expect(bySlug("film-night").coverImage).toBeNull();
    expect(getEventCoverImage(bySlug("film-night"))).toBeNull();

    const detail = (await readPublishedGalleryEvent(slug("testing-day")))!;
    expect(detail.coverImage).toBe(url("photo-0"));
    expect(detail.mediaItems.map((item) => item.mediaUrl)).not.toContain(url("hidden"));
    expect(detail).toMatchObject({ mediaCount: 14, imageCount: 12, videoCount: 2 });
    expect(getEventCoverImage({ ...detail, coverImage: null })).toBe(url("photo-0"));
    expect(getEventCoverImage({ coverImage: null, mediaItems: detail.mediaItems.filter((item) => item.mediaType === "VIDEO") })).toBeNull();
  });

  it("returns null only for an absent or unpublished event", async () => {
    expect(await readPublishedGalleryEvent(slug("draft"))).toBeNull();
    expect(await getGalleryEvent(slug("missing"))).toBeNull();
  });

  it("serves the corrected counts through the public JSON routes", async () => {
    const list = await listRoute();
    const body = (await list.json()) as { events: { slug: string; imageCount: number; videoCount: number }[] };
    expect(body.events.find((event) => event.slug === slug("testing-day"))).toMatchObject({ imageCount: 12, videoCount: 2 });

    const missing = await detailRoute(createRouteRequest(`/api/gallery/events/${slug("draft")}`), { params: Promise.resolve({ slug: slug("draft") }) });
    expect(missing.status).toBe(404);
  });

  it("reports an unavailable source as a failure, not as an absent event", async () => {
    const spy = vi.spyOn(prisma.galleryEvent, "findFirst").mockRejectedValueOnce(new Error("connection refused"));
    await expect(getGalleryEvent(slug("walk"))).rejects.toThrow("connection refused");
    spy.mockRejectedValueOnce(new Error("connection refused"));
    const response = await detailRoute(createRouteRequest(`/api/gallery/events/${slug("walk")}`), { params: Promise.resolve({ slug: slug("walk") }) });
    expect(response.status).toBe(500);
    spy.mockRestore();
  });
});
