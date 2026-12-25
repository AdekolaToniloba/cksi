// DB-backed gallery events (EventLayout). Curated albums from the approved HTML live at /gallery/albums/<key>.
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getGalleryEvent, getEventCoverImage } from "@/lib/gallery";
import { generateMetadata as createMetadata, siteUrl } from "@/lib/seo";
import { StructuredData } from "@/components/seo/structured-data";
import { EventLayout } from "@/components/cksi/event-layout";

// The event data is already cached for 60 seconds (lib/gallery.ts); cache the
// rendered page for the same time instead of rendering it on every view. No
// paths are built at build time, so builds still need no database.
export const revalidate = 60;
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return [];
}

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getGalleryEvent(slug);

  if (!event) {
    return createMetadata({
      title: "Event Not Found — CKSI",
      description: "This gallery event could not be found.",
      url: `/gallery/${encodeURIComponent(slug)}`,
      index: false,
      follow: false,
    });
  }

  const description =
    event.description?.trim() ||
    `Photos and videos from ${event.title} by CKSI in ${event.location ?? "Nigeria"}.`;

  return createMetadata({
    title: `${event.title} — CKSI Gallery`,
    description,
    url: `/gallery/${encodeURIComponent(event.slug)}`,
    image: getEventCoverImage(event) || undefined,
  });
}

export default async function GalleryEventPage({ params }: Props) {
  const { slug } = await params;
  const event = await getGalleryEvent(slug);

  if (!event) notFound();

  return (
    <>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@type": "ImageGallery",
          name: event.title,
          description: event.description || undefined,
          url: siteUrl(`/gallery/${encodeURIComponent(event.slug)}`),
          image: getEventCoverImage(event) || undefined,
          datePublished: event.createdAt,
        }}
      />
      <EventLayout event={event} />
    </>
  );
}
