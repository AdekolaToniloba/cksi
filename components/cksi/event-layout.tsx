/* Generic photo-essay layout for DB gallery events without a bespoke design, using the
   approved album markup (journal / viewer / filmstrip) from design-review/pages/iwaya.html. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { GalleryEventDetail } from "@/lib/gallery";
import { formatLongDate, NBSP, pluralize } from "@/components/cksi/format";
import { ArrowLeftIcon, ArrowRightIcon, Grid2x2Icon, ImagesIcon, Maximize2Icon, PlayIcon, XIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

type Media = GalleryEventDetail["mediaItems"][number];

const pad = (value: number) => String(value).padStart(2, "0");

function Shot({ photo, index, total, caption, eager = false }: { photo: Media; index: number; total: number; caption: string; eager?: boolean }) {
  return (
    <figure className={"frame-shot s" + index}>
      <button type="button" className="shot" aria-label={"Open " + (index + 1) + " of " + total + ". " + caption}>
        <img
          className="photo"
          src={photo.mediaUrl}
          alt={caption}
          width={photo.width ?? undefined}
          height={photo.height ?? undefined}
          decoding="async"
          loading={eager ? "eager" : "lazy"}
          data-full={photo.mediaUrl}
        />
        <span><Maximize2Icon width="20" height="20" /></span>
      </button>
      <figcaption>
        <span>{pad(index + 1) + " / " + pad(total)}</span>
        {caption}
      </figcaption>
    </figure>
  );
}

export function EventLayout({ event }: { event: GalleryEventDetail }) {
  const media = [...event.mediaItems].sort((a, b) => a.orderIndex - b.orderIndex);
  const photos = media.filter((item) => item.mediaType === "IMAGE");
  const films = media.filter((item) => item.mediaType === "VIDEO");
  const total = photos.length;
  const captionFor = (item: Media, index: number) => item.title || item.description || event.title + ", photo " + (index + 1);
  const eyebrow = [event.location, formatLongDate(event.eventDate)].filter(Boolean).join(" · ");
  const [lead, ...rest] = photos;
  const groups: Media[][] = [];
  for (let i = 0; i < rest.length; i += 2) groups.push(rest.slice(i, i + 2));
  const counts = [total > 0 ? pluralize(total, "photo") : null, films.length > 0 ? pluralize(films.length, "short film") : null]
    .filter(Boolean)
    .join(" " + NBSP + " · " + NBSP + " ");

  return (
    <div className="journal square">
      <div className="album-top wrap">
        <Link className="back" href="/gallery">
          <ArrowLeftIcon width="21" height="21" /> All albums
        </Link>
        <span>Photo essay</span>
      </div>
      <section className="folio-open wrap">
        <div className="folio-copy">
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h1>{event.title}</h1>
          {event.description && <p>{event.description}</p>}
          <div className="actions">
            {total > 0 && (
              <button type="button" className="btn open-viewer">
                <ImagesIcon width="21" height="21" />
                {"View " + pluralize(total, "photo")}
              </button>
            )}
            {films.length > 0 && (
              <a href="#film" className="textlink">
                <span>Watch film</span>
                <PlayIcon width="20" height="20" />
              </a>
            )}
          </div>
        </div>
        {lead && (
          <div className="front-photo">
            <Shot photo={lead} index={0} total={total} caption={captionFor(lead, 0)} eager />
          </div>
        )}
      </section>
      {counts && (
        <div className="wrap photo-switch" id="essay">
          <div>{counts}</div>
          {total > 1 && (
            <button type="button" className="grid-toggle" aria-pressed="false">
              <Grid2x2Icon width="20" height="20" />
              <span>Show photo grid</span>
            </button>
          )}
        </div>
      )}
      <div className="wrap essay-body">
        {groups.length > 0 && (
          <section className="chapter">
            {groups.map((group, g) => (
              <div className={group.length > 1 ? "pair" : "wide-frame"} key={group[0].id}>
                {group.map((photo, j) => {
                  const index = 1 + g * 2 + j;
                  return <Shot key={photo.id} photo={photo} index={index} total={total} caption={captionFor(photo, index)} />;
                })}
              </div>
            ))}
          </section>
        )}
        {films.map((film, i) => (
          <section className="story-film" id={i === 0 ? "film" : undefined} key={film.id}>
            <div className="film-window">
              <video data-cksi-sound="" playsInline preload="none" controls src={film.mediaUrl} aria-label={film.title || event.title} />
            </div>
            <div>
              <div className="eyebrow">Short film</div>
              <h2>{film.title || event.title}</h2>
              {film.description && <p>{film.description}</p>}
            </div>
          </section>
        ))}
      </div>
      {total > 0 && (
        <dialog className="viewer" aria-label="Photo viewer">
          <div className="row">
            <p id="count" aria-live="polite"></p>
            <button className="circle" aria-label="Close photo" id="close">
              <XIcon width="21" height="21" />
            </button>
          </div>
          <div className="frame">
            <img alt="" id="view" />
          </div>
          <div className="row">
            <p id="caption"></p>
            <div className="row">
              <button className="circle" aria-label="Previous image" data-move="-1">
                <ArrowLeftIcon width="21" height="21" />
              </button>
              <button className="circle" aria-label="Next image" data-move="1">
                <ArrowRightIcon width="21" height="21" />
              </button>
            </div>
          </div>
          <div className="filmstrip" aria-label="Choose a photograph">
            {photos.map((photo, i) => (
              <button type="button" data-position={i} key={photo.id} aria-label={"Photo " + (i + 1) + ". " + captionFor(photo, i)}>
                <img
                  className="photo"
                  src={photo.mediaUrl}
                  alt=""
                  width={photo.width ?? undefined}
                  height={photo.height ?? undefined}
                  decoding="async"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        </dialog>
      )}
      <section className="nextspread">
        <div className="wrap">
          <Link href="/gallery" className="textlink">
            <span>Browse all albums</span>
            <ArrowRightIcon width="20" height="20" />
          </Link>
        </div>
      </section>
      <PageEffects />
    </div>
  );
}
