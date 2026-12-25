/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon, ArrowUpRightIcon, FilmIcon, ImagesIcon, PlayIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function GalleryPage({ extraAlbums, albumSummary, loadFailed }: { extraAlbums?: ReactNode; albumSummary?: ReactNode; loadFailed?: boolean }) {
  return (
    <>
      <section className="wrap pad collection">
        <div className="eyebrow">CKSI in pictures</div>
        <div className="collection-heading">
          <h1>
            Life in
            {" "}
            <em>the field.</em>
          </h1>
          <p>
            From a radio booth to a classroom in Yaba, follow the people who bring sickle cell education and testing to their communities.
          </p>
        </div>
        <div className="collection-bar">
          <span>{albumSummary}</span>
          <Link href="/blog" className="textlink">
            <span>Read the stories</span>
            <ArrowRightIcon width="20" height="20" />
          </Link>
        </div>
        <div className="collection-grid">
            <article className="album-item">
              <Link className="album-ref" href="/gallery/albums/walk">
                <figure>
                  <img
                    className="photo archive a217"
                    src="/cksi/archive-217.jpg"
                    alt="Two walkers stand between the red canopies."
                    width="2048"
                    height="1639"
                    decoding="async"
                    loading="eager"
                  />
                  <span><ImagesIcon width="20" height="20" />17</span>
                </figure>
                <div>
                  <div className="eyebrow">Lagos · 22 June 2024</div>
                  <h2>Red Umbrella Walk{" "}<ArrowUpRightIcon width="20" height="20" /></h2>
                </div>
              </Link>
            </article>
            <article className="album-item">
              <Link className="album-ref" href="/gallery/albums/igando">
                <figure>
                  <img
                    className="photo archive a389"
                    src="/cksi/medium-389.jpg"
                    alt="Two students share a placard in the audience."
                    width="2048"
                    height="1639"
                    decoding="async"
                    loading="eager"
                  />
                  <span><ImagesIcon width="20" height="20" />16</span>
                </figure>
                <div>
                  <div className="eyebrow">Red Campus Tour · Igando</div>
                  <h2>A sign in Igando{" "}<ArrowUpRightIcon width="20" height="20" /></h2>
                </div>
              </Link>
            </article>
            <article className="album-item">
              <Link className="album-ref" href="/gallery/albums/iwaya">
                <figure>
                  <img
                    className="photo archive a463"
                    src="/cksi/medium-463.jpg"
                    alt="A group holds up information cards beside the CKSI banner."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                  />
                  <span><ImagesIcon width="20" height="20" />15 &nbsp;{" "}<FilmIcon />{" "}1</span>
                </figure>
                <div>
                  <div className="eyebrow">Iwaya, Lagos · 25 May 2025</div>
                  <h2>A day in Iwaya{" "}<ArrowUpRightIcon width="20" height="20" /></h2>
                </div>
              </Link>
              <Link href="/gallery/albums/iwaya#film" className="textlink">
                <span>Watch the 10-second film</span>
                <PlayIcon />
              </Link>
            </article>
            <article className="album-item">
              <Link className="album-ref" href="/gallery/albums/yaba">
                <figure>
                  <img
                    className="photo archive a725"
                    src="/cksi/medium-725.jpg"
                    alt="Two students share a message beside the classroom window."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                  />
                  <span><ImagesIcon width="20" height="20" />16 &nbsp;{" "}<FilmIcon />{" "}1</span>
                </figure>
                <div>
                  <div className="eyebrow">Red Campus Tour · Yaba</div>
                  <h2>A classroom in Yaba{" "}<ArrowUpRightIcon width="20" height="20" /></h2>
                </div>
              </Link>
              <Link href="/gallery/albums/yaba#film" className="textlink">
                <span>Watch the 12-second film</span>
                <PlayIcon />
              </Link>
            </article>
            <article className="album-item">
              <Link className="album-ref" href="/gallery/albums/lasu">
                <figure>
                  <img
                    className="photo archive a263"
                    src="/cksi/medium-263.jpg"
                    alt="A guest points to the station name on the studio wall."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                  />
                  <span><ImagesIcon width="20" height="20" />14</span>
                </figure>
                <div>
                  <div className="eyebrow">Red Campus Tour · Lagos State University</div>
                  <h2>On air at LASU{" "}<ArrowUpRightIcon width="20" height="20" /></h2>
                </div>
              </Link>
            </article>
            <article className="album-item">
              <Link className="album-ref" href="/gallery/albums/unilag">
                <figure>
                  <img
                    className="photo archive a786"
                    src="/cksi/medium-786.jpg"
                    alt="Applause during the campus discussion."
                    width="2048"
                    height="1639"
                    decoding="async"
                    loading="lazy"
                  />
                  <span><ImagesIcon width="20" height="20" />17</span>
                </figure>
                <div>
                  <div className="eyebrow">University of Lagos</div>
                  <h2>Testing day at UNILAG{" "}<ArrowUpRightIcon width="20" height="20" /></h2>
                </div>
              </Link>
            </article>
            <article className="album-item">
              <Link className="album-ref" href="/gallery/albums/quiz">
                <figure>
                  <img
                    className="photo archive a150"
                    src="/cksi/medium-150.jpg"
                    alt="Students, hosts and guests gather after the school quiz and debate."
                    width="2048"
                    height="1152"
                    decoding="async"
                    loading="lazy"
                  />
                  <span><ImagesIcon width="20" height="20" />7 &nbsp;{" "}<FilmIcon />{" "}1</span>
                </figure>
                <div>
                  <div className="eyebrow">World Sickle Cell Day · Schools</div>
                  <h2>The school quiz and debate{" "}<ArrowUpRightIcon width="20" height="20" /></h2>
                </div>
              </Link>
              <Link href="/gallery/albums/quiz#film" className="textlink">
                <span>Watch the 11-second film</span>
                <PlayIcon />
              </Link>
            </article>
          {extraAlbums}
        </div>
        {loadFailed && (
          <p className="notice" role="status">
            Newer albums could not be loaded right now. Please check back soon.
          </p>
        )}
      </section>
      <section className="join mural">
        <div className="neighbourhood">
          <img className="print print-testing" src="/cksi/testing.svg" alt="" />
        </div>
        <div className="wrap">
          <h2>
            Bring a testing day
            {" "}
            <em>to your community.</em>
          </h2>
          <p>Help organise a local event, welcome families or introduce CKSI to your school.</p>
          <div className="actions">
            <Link href="/volunteer" className="btn">
              <span>Volunteer with CKSI</span>
              <ArrowRightIcon />
            </Link>
            <Link href="/partnerships" className="textlink">
              <span>Host an outreach</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
