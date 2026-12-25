/* From design-review/pages/stories.html. Curated stories are static content (/blog/stories/<key>); DB posts arrive as
   extraStories. Filters and pagination are driven by app/blog/page.tsx. */
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/cksi/icons";
import type { StoryKey } from "@/components/cksi/designed-content";
import { PageEffects } from "@/components/cksi/site-effects";

type StoriesPageProps = {
  /** Curated stories to show (already filtered; empty on later pages). */
  curated: readonly StoryKey[];
  /** Non-story features (campus tour, Red Umbrella Walk): unfiltered first page only. */
  showFeatures: boolean;
  extraStories?: ReactNode;
  filterLabel?: string;
  clearHref?: string;
  empty?: boolean;
  loadFailed?: boolean;
  prevHref?: string;
  nextHref?: string;
  pageLabel?: string;
};

export function StoriesPage({
  curated,
  showFeatures,
  extraStories,
  filterLabel,
  clearHref,
  empty,
  loadFailed,
  prevHref,
  nextHref,
  pageLabel,
}: StoriesPageProps) {
  return (
    <>
      <section className="wrap pad news-title">
        <div className="eyebrow">Stories &amp; photographs</div>
        <h1>
          From the
          {" "}
          <em>field.</em>
        </h1>
        {filterLabel && (
          <p className="lead">
            Showing stories for {filterLabel}.{" "}
            {clearHref && (
              <Link href={clearHref} className="textlink">
                <span>Show all stories</span>
                <ArrowRightIcon />
              </Link>
            )}
          </p>
        )}
      </section>
      {showFeatures && (
        <section className="wrap pad field-feature">
          <figure className="document ">
            <img
              className="photo archive a375"
              src="/cksi/medium-375.jpg"
              alt="Two speakers share the floor at the Igando stop."
              width="2048"
              height="1463"
              decoding="async"
              loading="eager"
            />
          </figure>
          <div>
            <div className="eyebrow">Red Campus Tour</div>
            <h2>The room has the microphone</h2>
            <p>
              A question from a student, a radio conversation and a procession of printed messages. Three glimpses of the Red Campus Tour in Lagos.
            </p>
            <Link href="/programs/campus-tour" className="textlink">
              <span>Follow the tour</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </section>
      )}
      {curated.includes("families-story") && (
        <div className="paperband">
          <section className="family-line wrap pad">
            <img className="print print-families" src="/cksi/families.svg" alt="" />
            <div>
              <div className="eyebrow">Family story &nbsp; / &nbsp; Lagos</div>
              <h2>
                Back in
                {" "}
                <em>class.</em>
              </h2>
            </div>
            <div>
              <p>
                A five-year-old kept missing school. His parents needed help finding a specialist and paying for medicine.
              </p>
              <Link href="/blog/stories/families-story" className="textlink">
                <span>Read the family story</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </section>
        </div>
      )}
      {curated.includes("screening-story") && (
        <section className="wrap pad field-feature">
          <figure className="document ">
            <img
              className="photo archive a489"
              src="/cksi/medium-489.jpg"
              alt="A listener smiles during the session."
              width="1638"
              height="2048"
              decoding="async"
              loading="lazy"
            />
          </figure>
          <div>
            <div className="eyebrow">Community testing &nbsp; / &nbsp; Iwaya</div>
            <h2>What happens after a test?</h2>
            <p>
              In March 2025, a medical team brought screening and counselling into the neighbourhood. Read how they helped residents plan their next steps.
            </p>
            <Link href="/blog/stories/screening-story" className="textlink">
              <span>Read the Iwaya story</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </section>
      )}
      {extraStories}
      {(empty || loadFailed) && (
        <section className="wrap pad">
          <p className="notice" role="status">
            {loadFailed
              ? "More stories could not be loaded right now. Please check back soon."
              : "No stories match this search yet."}
          </p>
        </section>
      )}
      {(prevHref || nextHref) && (
        <nav className="wrap pad actions" aria-label="Story pages">
          {prevHref && (
            <Link href={prevHref} className="textlink" rel="prev">
              <ArrowLeftIcon />
              <span>Newer stories</span>
            </Link>
          )}
          {pageLabel && <span aria-current="page">{pageLabel}</span>}
          {nextHref && (
            <Link href={nextHref} className="textlink" rel="next">
              <span>Older stories</span>
              <ArrowRightIcon />
            </Link>
          )}
        </nav>
      )}
      {showFeatures && (
        <section className="campaign">
          <div className="wrap halves">
            <div>
              <div className="eyebrow">Red Umbrella Walk &nbsp; / &nbsp; Lagos</div>
              <h2 className="poster">
                Stop the
                <br />
                <span>stigma.</span>
              </h2>
              <p>
                On 22 June 2024, CKSI joined other sickle cell advocates in the streets of Lagos. Under the red umbrellas, people carried a message about how we treat one another.
              </p>
              <Link href="/gallery/albums/walk" className="textlink">
                <span>See the walk</span>
                <ArrowRightIcon />
              </Link>
            </div>
            <Link
              className="doc-link"
              href="/gallery/albums/walk"
              aria-label="Open Red Umbrella Walk photo essay"
            >
              <img
                className="photo archive a241"
                src="/cksi/medium-241.jpg"
                alt="A walker holds a folded umbrella and a campaign placard."
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </Link>
          </div>
        </section>
      )}
      <section className="join">
        <div className="wrap">
          <h2>
            Lagos in
            {" "}
            <em>pictures.</em>
          </h2>
          <p>Explore albums from CKSI events across Lagos.</p>
          <div className="actions">
            <Link href="/gallery" className="btn">
              <span>View the albums</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
