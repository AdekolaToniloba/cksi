// /gallery → design-review/pages/gallery.html. Curated albums always render; published DB events are added after them.
import { getGalleryEvents, getEventCoverImage } from "@/lib/gallery";
import { CURATED_ALBUM_SOURCE_SLUGS, CURATED_ALBUM_TOTALS } from "@/components/cksi/designed-content";
import { AlbumCard } from "@/components/cksi/album-card";
import { NBSP, pluralize } from "@/components/cksi/format";
import { GalleryPage } from "@/components/cksi/pages/gallery";

// Same refresh interval as before; the albums are read from the database through lib/gallery.
export const revalidate = 60;

export default async function GalleryRoute() {
  let loadFailed = false;
  const events = await getGalleryEvents().catch((error: unknown) => {
    console.error("[gallery] could not load published events", error);
    loadFailed = true;
    return [];
  });
  // DB copies of a curated album (same source slug) are not listed twice.
  const extras = events.filter((event) => !CURATED_ALBUM_SOURCE_SLUGS.includes(event.slug));
  const albums = CURATED_ALBUM_TOTALS.albums + extras.length;
  const frames = CURATED_ALBUM_TOTALS.frames + extras.reduce((sum, event) => sum + event.imageCount, 0);
  const films = CURATED_ALBUM_TOTALS.films + extras.reduce((sum, event) => sum + event.videoCount, 0);
  const separator = " " + NBSP + " / " + NBSP + " ";
  return (
    <GalleryPage
      extraAlbums={extras.map((event) => <AlbumCard key={event.id} event={event} cover={getEventCoverImage(event)} />)}
      albumSummary={[pluralize(albums, "album"), pluralize(frames, "frame"), pluralize(films, "film")].join(separator)}
      loadFailed={loadFailed}
    />
  );
}
