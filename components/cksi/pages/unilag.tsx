/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, Grid2x2Icon, ImagesIcon, Maximize2Icon, XIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function UnilagPage() {
  return (
    <>
      <div className="journal canopy">
        <div className="album-top wrap">
          <Link className="back" href="/gallery"><ArrowLeftIcon />{" "}All albums</Link>
          <span>Photo essay &nbsp; 06 / 07</span>
        </div>
        {" "}
        <section className="folio-open wrap">
          <div className="folio-copy">
            <div className="eyebrow">Free genotype testing · University of Lagos</div>
            <h1>
              Testing day
              {" "}
              <em>at UNILAG.</em>
            </h1>
            <p>
              A student stands to speak beneath the canopy. The outreach team has set up a table for free genotype testing.
            </p>
            <div className="actions">
              <button type="button" className="btn open-viewer"><ImagesIcon />View 17 photos</button>
              <a href="#essay" className="textlink">
                <span>Explore the story</span>
                <ArrowDownIcon />
              </a>
            </div>
          </div>
          <div className="front-photo">
            <figure className="frame-shot s0">
              <button
                type="button"
                className="shot"
                aria-label="Open 1 of 17. A participant stands to speak beneath the canopy."
              >
                <img
                  className="photo archive a783"
                  src="/cksi/medium-783.jpg"
                  alt="A participant stands to speak beneath the canopy."
                  width="2048"
                  height="1639"
                  decoding="async"
                  loading="eager"
                  data-full="/cksi/archive-783.jpg"
                />
                <span><Maximize2Icon /></span>
              </button>
              <figcaption>
                <span>01 / 17</span>
                A participant stands to speak beneath the canopy.
              </figcaption>
            </figure>
            <div className="stamp-art">
              <img className="print print-testing" src="/cksi/testing.svg" alt="" />
            </div>
          </div>
        </section>
        <div className="wrap photo-switch" id="essay">
          <div>17 photos</div>
          <button type="button" className="grid-toggle" aria-pressed="false">
            <Grid2x2Icon />
            <span>Show photo grid</span>
          </button>
        </div>
        <div className="wrap essay-body">
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">01 &nbsp; / &nbsp; Under the canopy</div>
              <h2>A question from the floor.</h2>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s1">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 2 of 17. Rows of visitors waiting under the canopy."
                >
                  <img
                    className="photo archive a762"
                    src="/cksi/medium-762.jpg"
                    alt="Rows of visitors waiting under the canopy."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-762.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>02 / 17</span>
                  Rows of visitors waiting under the canopy.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s2">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 3 of 17. A row of students listening at the University of Lagos."
                >
                  <img
                    className="photo archive a775"
                    src="/cksi/medium-775.jpg"
                    alt="A row of students listening at the University of Lagos."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-775.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>03 / 17</span>
                  A row of students listening at the University of Lagos.
                </figcaption>
              </figure>
              <figure className="frame-shot s3">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 4 of 17. A speaker addresses the group on campus."
                >
                  <img
                    className="photo archive a778"
                    src="/cksi/medium-778.jpg"
                    alt="A speaker addresses the group on campus."
                    width="2048"
                    height="1639"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-778.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>04 / 17</span>
                  A speaker addresses the group on campus.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s4">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 5 of 17. A question from the audience at the University of Lagos."
                >
                  <img
                    className="photo archive a784"
                    src="/cksi/medium-784.jpg"
                    alt="A question from the audience at the University of Lagos."
                    width="2048"
                    height="1641"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-784.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>05 / 17</span>
                  A question from the audience at the University of Lagos.
                </figcaption>
              </figure>
              <figure className="frame-shot s5">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 6 of 17. Applause during the campus discussion."
                >
                  <img
                    className="photo archive a786"
                    src="/cksi/medium-786.jpg"
                    alt="Applause during the campus discussion."
                    width="2048"
                    height="1639"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-786.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>06 / 17</span>
                  Applause during the campus discussion.
                </figcaption>
              </figure>
            </div>
          </section>
          <div className="essay-note ">
            <img className="print print-counselling" src="/cksi/counselling.svg" alt="" />
            <div>
              <div className="eyebrow">From the day</div>
              <h2>
                After the
                {" "}
                <em>discussion.</em>
              </h2>
            </div>
            <div>
              <p id="film-desc">
                The open session gave students a chance to ask questions together. At the outreach table, they could talk to the team one to one and decide whether to take a test.
              </p>
              <Link href="/partnerships" className="textlink">
                <span>Host a testing day</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">02 &nbsp; / &nbsp; After the discussion</div>
              <h2>Time for a conversation.</h2>
            </div>
            <div className="pair">
              <figure className="frame-shot s6">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 7 of 17. Team members set out supplies beneath the canopy."
                >
                  <img
                    className="photo archive a755"
                    src="/cksi/medium-755.jpg"
                    alt="Team members set out supplies beneath the canopy."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-755.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>07 / 17</span>
                  Team members set out supplies beneath the canopy.
                </figcaption>
              </figure>
              <figure className="frame-shot s7">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 8 of 17. Visitors and staff talk across the testing table."
                >
                  <img
                    className="photo archive a759"
                    src="/cksi/medium-759.jpg"
                    alt="Visitors and staff talk across the testing table."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-759.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>08 / 17</span>
                  Visitors and staff talk across the testing table.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s8">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 9 of 17. A visitor talks with two members of the testing team."
                >
                  <img
                    className="photo archive a764"
                    src="/cksi/medium-764.jpg"
                    alt="A visitor talks with two members of the testing team."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-764.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>09 / 17</span>
                  A visitor talks with two members of the testing team.
                </figcaption>
              </figure>
              <figure className="frame-shot s9">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 10 of 17. A member of the testing team at the University of Lagos."
                >
                  <img
                    className="photo archive a767"
                    src="/cksi/medium-767.jpg"
                    alt="A member of the testing team at the University of Lagos."
                    width="2048"
                    height="1639"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-767.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>10 / 17</span>
                  A member of the testing team at the University of Lagos.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s10">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 11 of 17. A closer look at the supplies on the testing table."
                >
                  <img
                    className="photo archive a792"
                    src="/cksi/medium-792.jpg"
                    alt="A closer look at the supplies on the testing table."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-792.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>11 / 17</span>
                  A closer look at the supplies on the testing table.
                </figcaption>
              </figure>
              <figure className="frame-shot s11">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 12 of 17. A member of the screening team at her station."
                >
                  <img
                    className="photo archive a793"
                    src="/cksi/medium-793.jpg"
                    alt="A member of the screening team at her station."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-793.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>12 / 17</span>
                  A member of the screening team at her station.
                </figcaption>
              </figure>
            </div>
          </section>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">03 &nbsp; / &nbsp; Out on campus</div>
              <h2>A few familiar faces.</h2>
            </div>
            <div className="pair">
              <figure className="frame-shot s12">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 13 of 17. A group of visitors talks with the team after the event."
                >
                  <img
                    className="photo archive a796"
                    src="/cksi/medium-796.jpg"
                    alt="A group of visitors talks with the team after the event."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-796.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>13 / 17</span>
                  A group of visitors talks with the team after the event.
                </figcaption>
              </figure>
              <figure className="frame-shot s13">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 14 of 17. A smiling member of the outreach team on campus."
                >
                  <img
                    className="photo archive a748"
                    src="/cksi/medium-748.jpg"
                    alt="A smiling member of the outreach team on campus."
                    width="1639"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-748.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>14 / 17</span>
                  A smiling member of the outreach team on campus.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s14">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 15 of 17. Friends gather outside after the campus session."
                >
                  <img
                    className="photo archive a749"
                    src="/cksi/medium-749.jpg"
                    alt="Friends gather outside after the campus session."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-749.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>15 / 17</span>
                  Friends gather outside after the campus session.
                </figcaption>
              </figure>
              <figure className="frame-shot s15">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 16 of 17. Three members of the campus outreach team by the CKSI banner."
                >
                  <img
                    className="photo archive a731"
                    src="/cksi/medium-731.jpg"
                    alt="Three members of the campus outreach team by the CKSI banner."
                    width="2048"
                    height="1639"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-731.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>16 / 17</span>
                  Three members of the campus outreach team by the CKSI banner.
                </figcaption>
              </figure>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s16">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 17 of 17. Team members beside the banners on campus."
                >
                  <img
                    className="photo archive a757"
                    src="/cksi/medium-757.jpg"
                    alt="Team members beside the banners on campus."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-757.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>17 / 17</span>
                  Team members beside the banners on campus.
                </figcaption>
              </figure>
            </div>
          </section>
        </div>
        <dialog className="viewer" aria-label="Photo viewer">
          <div className="row">
            <p id="count" aria-live="polite" />
            <button className="circle" aria-label="Close photo" id="close"><XIcon /></button>
          </div>
          <div className="frame">
            <img alt="" id="view" />
          </div>
          <div className="row">
            <p id="caption" />
            <div className="row">
              <button className="circle" aria-label="Previous image" data-move="-1"><ArrowLeftIcon /></button>
              <button className="circle" aria-label="Next image" data-move="1"><ArrowRightIcon /></button>
            </div>
          </div>
          <div className="filmstrip" aria-label="Choose a photograph">
            <button
              type="button"
              data-position="0"
              aria-label="Photo 1. A participant stands to speak beneath the canopy."
            >
              <img
                className="photo archive a783"
                src="/cksi/thumb-783.jpg"
                alt=""
                width="2048"
                height="1639"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="1"
              aria-label="Photo 2. Rows of visitors waiting under the canopy."
            >
              <img
                className="photo archive a762"
                src="/cksi/thumb-762.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="2"
              aria-label="Photo 3. A row of students listening at the University of Lagos."
            >
              <img
                className="photo archive a775"
                src="/cksi/thumb-775.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="3"
              aria-label="Photo 4. A speaker addresses the group on campus."
            >
              <img
                className="photo archive a778"
                src="/cksi/thumb-778.jpg"
                alt=""
                width="2048"
                height="1639"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="4"
              aria-label="Photo 5. A question from the audience at the University of Lagos."
            >
              <img
                className="photo archive a784"
                src="/cksi/thumb-784.jpg"
                alt=""
                width="2048"
                height="1641"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="5"
              aria-label="Photo 6. Applause during the campus discussion."
            >
              <img
                className="photo archive a786"
                src="/cksi/thumb-786.jpg"
                alt=""
                width="2048"
                height="1639"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="6"
              aria-label="Photo 7. Team members set out supplies beneath the canopy."
            >
              <img
                className="photo archive a755"
                src="/cksi/thumb-755.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="7"
              aria-label="Photo 8. Visitors and staff talk across the testing table."
            >
              <img
                className="photo archive a759"
                src="/cksi/thumb-759.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="8"
              aria-label="Photo 9. A visitor talks with two members of the testing team."
            >
              <img
                className="photo archive a764"
                src="/cksi/thumb-764.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="9"
              aria-label="Photo 10. A member of the testing team at the University of Lagos."
            >
              <img
                className="photo archive a767"
                src="/cksi/thumb-767.jpg"
                alt=""
                width="2048"
                height="1639"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="10"
              aria-label="Photo 11. A closer look at the supplies on the testing table."
            >
              <img
                className="photo archive a792"
                src="/cksi/thumb-792.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="11"
              aria-label="Photo 12. A member of the screening team at her station."
            >
              <img
                className="photo archive a793"
                src="/cksi/thumb-793.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="12"
              aria-label="Photo 13. A group of visitors talks with the team after the event."
            >
              <img
                className="photo archive a796"
                src="/cksi/thumb-796.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="13"
              aria-label="Photo 14. A smiling member of the outreach team on campus."
            >
              <img
                className="photo archive a748"
                src="/cksi/thumb-748.jpg"
                alt=""
                width="1639"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="14"
              aria-label="Photo 15. Friends gather outside after the campus session."
            >
              <img
                className="photo archive a749"
                src="/cksi/thumb-749.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="15"
              aria-label="Photo 16. Three members of the campus outreach team by the CKSI banner."
            >
              <img
                className="photo archive a731"
                src="/cksi/thumb-731.jpg"
                alt=""
                width="2048"
                height="1639"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="16"
              aria-label="Photo 17. Team members beside the banners on campus."
            >
              <img
                className="photo archive a757"
                src="/cksi/thumb-757.jpg"
                alt=""
                width="2048"
                height="1365"
                decoding="async"
                loading="lazy"
              />
            </button>
          </div>
        </dialog>
        <section className="nextspread">
          <div className="wrap">
            <Link className="album-ref" href="/gallery/albums/quiz">
              <img
                className="photo archive a142"
                src="/cksi/medium-142.jpg"
                alt="Students and organisers hold up messages about sickle cell and stigma."
                width="2048"
                height="1152"
                decoding="async"
                loading="lazy"
              />
              <div>
                <div className="eyebrow">Next album</div>
                <h3>The school quiz and debate{" "}<ArrowUpRightIcon width="20" height="20" /></h3>
              </div>
            </Link>
            <Link href="/gallery" className="textlink">
              <span>Browse all albums</span>
              <ArrowRightIcon width="20" height="20" />
            </Link>
          </div>
        </section>
      </div>
      <PageEffects />
    </>
  );
}
