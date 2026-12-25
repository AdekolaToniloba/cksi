/* A DB gallery event without a bespoke design, using the approved .album-item markup
   from design-review/pages/gallery.html. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { GalleryEvent } from "@/lib/gallery";
import { formatLongDate, NBSP } from "@/components/cksi/format";
import { ArrowUpRightIcon, FilmIcon, ImagesIcon } from "@/components/cksi/icons";

export function AlbumCard({ event, cover }: { event: GalleryEvent; cover: string | null }) {
  const eyebrow = [event.location, formatLongDate(event.eventDate)].filter(Boolean).join(" · ");
  return (
    <article className="album-item">
      <Link className="album-ref" href={"/gallery/" + encodeURIComponent(event.slug)}>
        <figure>
          {cover && <img className="photo" src={cover} alt={event.title} decoding="async" loading="lazy" />}
          <span>
            <ImagesIcon width="20" height="20" />
            {event.imageCount}
            {event.videoCount > 0 && (
              <>
                {" " + NBSP + " "}
                <FilmIcon width="20" height="20" />
                {" "}
                {event.videoCount}
              </>
            )}
          </span>
        </figure>
        <div>
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h2>
            {event.title}{" "}
            <ArrowUpRightIcon width="20" height="20" />
          </h2>
        </div>
      </Link>
    </article>
  );
}
