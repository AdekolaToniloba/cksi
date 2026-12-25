/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, Grid2x2Icon, ImagesIcon, Maximize2Icon, XIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function IgandoPage() {
  return (
    <>
      <div className="journal signs">
        <div className="album-top wrap">
          <Link className="back" href="/gallery"><ArrowLeftIcon />{" "}All albums</Link>
          <span>Photo essay &nbsp; 02 / 07</span>
        </div>
        {" "}
        <section className="folio-open wrap">
          <div className="folio-copy">
            <div className="eyebrow">Red Campus Tour · Igando</div>
            <h1>
              A sign
              {" "}
              <em>in Igando.</em>
            </h1>
            <p>
              In a hall full of blue uniforms, one student points to a sign. Three words sum up the reason for the visit.
            </p>
            <div className="actions">
              <button type="button" className="btn open-viewer"><ImagesIcon />View 16 photos</button>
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
                aria-label="Open 1 of 16. A student points to the words “Know your genotype”."
              >
                <img
                  className="photo archive a381"
                  src="/cksi/medium-381.jpg"
                  alt="A student points to the words “Know your genotype”."
                  width="2048"
                  height="1638"
                  decoding="async"
                  loading="eager"
                  data-full="/cksi/archive-381.jpg"
                />
                <span><Maximize2Icon /></span>
              </button>
              <figcaption>
                <span>01 / 16</span>
                A student points to the words “Know your genotype”.
              </figcaption>
            </figure>
            <div className="stamp-art">
              <img className="print print-placard" src="/cksi/placard.svg" alt="" />
            </div>
          </div>
        </section>
        <div className="wrap photo-switch" id="essay">
          <div>16 photos</div>
          <button type="button" className="grid-toggle" aria-pressed="false">
            <Grid2x2Icon />
            <span>Show photo grid</span>
          </button>
        </div>
        <div className="wrap essay-body">
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">01 &nbsp; / &nbsp; The welcome</div>
              <h2>A hall full of blue.</h2>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s1">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 2 of 16. Blue seats and a room full of standing students."
                >
                  <img
                    className="photo archive a369"
                    src="/cksi/medium-369.jpg"
                    alt="Blue seats and a room full of standing students."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-369.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>02 / 16</span>
                  Blue seats and a room full of standing students.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s2">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 3 of 16. A speaker opens the session in front of the tour banner."
                >
                  <img
                    className="photo archive a337"
                    src="/cksi/medium-337.jpg"
                    alt="A speaker opens the session in front of the tour banner."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-337.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>03 / 16</span>
                  A speaker opens the session in front of the tour banner.
                </figcaption>
              </figure>
              <figure className="frame-shot s3">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 4 of 16. At the front of the room, a speaker holds up a handout."
                >
                  <img
                    className="photo archive a357"
                    src="/cksi/medium-357.jpg"
                    alt="At the front of the room, a speaker holds up a handout."
                    width="2048"
                    height="1463"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-357.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>04 / 16</span>
                  At the front of the room, a speaker holds up a handout.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s4">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 5 of 16. Applause from a student beside the window."
                >
                  <img
                    className="photo archive a359"
                    src="/cksi/medium-359.jpg"
                    alt="Applause from a student beside the window."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-359.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>05 / 16</span>
                  Applause from a student beside the window.
                </figcaption>
              </figure>
              <figure className="frame-shot s5">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 6 of 16. A moment of shared laughter in the hall."
                >
                  <img
                    className="photo archive a367"
                    src="/cksi/medium-367.jpg"
                    alt="A moment of shared laughter in the hall."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-367.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>06 / 16</span>
                  A moment of shared laughter in the hall.
                </figcaption>
              </figure>
            </div>
          </section>
          <div className="essay-note ">
            <img className="print print-testing" src="/cksi/testing.svg" alt="" />
            <div>
              <div className="eyebrow">From the day</div>
              <h2>
                “Know your
                {" "}
                <em>genotype.”</em>
              </h2>
            </div>
            <div>
              <p id="film-desc">
                The same words turn up across the room and again at the outreach table. If you’re thinking about getting tested, start with a few questions about where to go and what to expect.
              </p>
              <Link href="/programs/genotype-testing#prompts" className="textlink">
                <span>Plan your questions</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">02 &nbsp; / &nbsp; From desk to desk</div>
              <h2>Passing the signs along.</h2>
            </div>
            <div className="pair">
              <figure className="frame-shot s6">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 7 of 16. A placard shared across a row of blue uniforms."
                >
                  <img
                    className="photo archive a324"
                    src="/cksi/medium-324.jpg"
                    alt="A placard shared across a row of blue uniforms."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-324.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>07 / 16</span>
                  A placard shared across a row of blue uniforms.
                </figcaption>
              </figure>
              <figure className="frame-shot s7">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 8 of 16. Two students show their campaign signs to the camera."
                >
                  <img
                    className="photo archive a327"
                    src="/cksi/medium-327.jpg"
                    alt="Two students show their campaign signs to the camera."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-327.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>08 / 16</span>
                  Two students show their campaign signs to the camera.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s8">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 9 of 16. Two students compare the printed materials."
                >
                  <img
                    className="photo archive a348"
                    src="/cksi/medium-348.jpg"
                    alt="Two students compare the printed materials."
                    width="2048"
                    height="1639"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-348.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>09 / 16</span>
                  Two students compare the printed materials.
                </figcaption>
              </figure>
              <figure className="frame-shot s9">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 10 of 16. Students in navy uniforms gather by the stair rail."
                >
                  <img
                    className="photo archive a343"
                    src="/cksi/medium-343.jpg"
                    alt="Students in navy uniforms gather by the stair rail."
                    width="2048"
                    height="1639"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-343.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>10 / 16</span>
                  Students in navy uniforms gather by the stair rail.
                </figcaption>
              </figure>
            </div>
          </section>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">03 &nbsp; / &nbsp; After the session</div>
              <h2>At the outreach table.</h2>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s10">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 11 of 16. The outreach table laid out before the session."
                >
                  <img
                    className="photo archive a394"
                    src="/cksi/medium-394.jpg"
                    alt="The outreach table laid out before the session."
                    width="2048"
                    height="1463"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-394.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>11 / 16</span>
                  The outreach table laid out before the session.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s11">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 12 of 16. Students gather around the table during a break in Igando."
                >
                  <img
                    className="photo archive a292"
                    src="/cksi/medium-292.jpg"
                    alt="Students gather around the table during a break in Igando."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-292.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>12 / 16</span>
                  Students gather around the table during a break in Igando.
                </figcaption>
              </figure>
              <figure className="frame-shot s12">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 13 of 16. Students in navy uniforms work together at the outreach table."
                >
                  <img
                    className="photo archive a293"
                    src="/cksi/medium-293.jpg"
                    alt="Students in navy uniforms work together at the outreach table."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-293.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>13 / 16</span>
                  Students in navy uniforms work together at the outreach table.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s13">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 14 of 16. Hosts and guests gather in front of the tour banner."
                >
                  <img
                    className="photo archive a305"
                    src="/cksi/medium-305.jpg"
                    alt="Hosts and guests gather in front of the tour banner."
                    width="2048"
                    height="1152"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-305.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>14 / 16</span>
                  Hosts and guests gather in front of the tour banner.
                </figcaption>
              </figure>
              <figure className="frame-shot s14">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 15 of 16. Two students pause by the railings in Igando."
                >
                  <img
                    className="photo archive a345"
                    src="/cksi/medium-345.jpg"
                    alt="Two students pause by the railings in Igando."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-345.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>15 / 16</span>
                  Two students pause by the railings in Igando.
                </figcaption>
              </figure>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s15">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 16 of 16. The group gathers between rows of blue desks in Igando."
                >
                  <img
                    className="photo archive a333"
                    src="/cksi/medium-333.jpg"
                    alt="The group gathers between rows of blue desks in Igando."
                    width="2048"
                    height="1152"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-333.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>16 / 16</span>
                  The group gathers between rows of blue desks in Igando.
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
              aria-label="Photo 1. A student points to the words “Know your genotype”."
            >
              <img
                className="photo archive a381"
                src="/cksi/thumb-381.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="1"
              aria-label="Photo 2. Blue seats and a room full of standing students."
            >
              <img
                className="photo archive a369"
                src="/cksi/thumb-369.jpg"
                alt=""
                width="2048"
                height="1365"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="2"
              aria-label="Photo 3. A speaker opens the session in front of the tour banner."
            >
              <img
                className="photo archive a337"
                src="/cksi/thumb-337.jpg"
                alt=""
                width="2048"
                height="1365"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="3"
              aria-label="Photo 4. At the front of the room, a speaker holds up a handout."
            >
              <img
                className="photo archive a357"
                src="/cksi/thumb-357.jpg"
                alt=""
                width="2048"
                height="1463"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="4"
              aria-label="Photo 5. Applause from a student beside the window."
            >
              <img
                className="photo archive a359"
                src="/cksi/thumb-359.jpg"
                alt=""
                width="2048"
                height="1365"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="5"
              aria-label="Photo 6. A moment of shared laughter in the hall."
            >
              <img
                className="photo archive a367"
                src="/cksi/thumb-367.jpg"
                alt=""
                width="2048"
                height="1365"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="6"
              aria-label="Photo 7. A placard shared across a row of blue uniforms."
            >
              <img
                className="photo archive a324"
                src="/cksi/thumb-324.jpg"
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
              aria-label="Photo 8. Two students show their campaign signs to the camera."
            >
              <img
                className="photo archive a327"
                src="/cksi/thumb-327.jpg"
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
              aria-label="Photo 9. Two students compare the printed materials."
            >
              <img
                className="photo archive a348"
                src="/cksi/thumb-348.jpg"
                alt=""
                width="2048"
                height="1639"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="9"
              aria-label="Photo 10. Students in navy uniforms gather by the stair rail."
            >
              <img
                className="photo archive a343"
                src="/cksi/thumb-343.jpg"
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
              aria-label="Photo 11. The outreach table laid out before the session."
            >
              <img
                className="photo archive a394"
                src="/cksi/thumb-394.jpg"
                alt=""
                width="2048"
                height="1463"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="11"
              aria-label="Photo 12. Students gather around the table during a break in Igando."
            >
              <img
                className="photo archive a292"
                src="/cksi/thumb-292.jpg"
                alt=""
                width="2048"
                height="1365"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="12"
              aria-label="Photo 13. Students in navy uniforms work together at the outreach table."
            >
              <img
                className="photo archive a293"
                src="/cksi/thumb-293.jpg"
                alt=""
                width="2048"
                height="1365"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="13"
              aria-label="Photo 14. Hosts and guests gather in front of the tour banner."
            >
              <img
                className="photo archive a305"
                src="/cksi/thumb-305.jpg"
                alt=""
                width="2048"
                height="1152"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="14"
              aria-label="Photo 15. Two students pause by the railings in Igando."
            >
              <img
                className="photo archive a345"
                src="/cksi/thumb-345.jpg"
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
              aria-label="Photo 16. The group gathers between rows of blue desks in Igando."
            >
              <img
                className="photo archive a333"
                src="/cksi/thumb-333.jpg"
                alt=""
                width="2048"
                height="1152"
                decoding="async"
                loading="lazy"
              />
            </button>
          </div>
        </dialog>
        <section className="nextspread">
          <div className="wrap">
            <Link className="album-ref" href="/gallery/albums/iwaya">
              <img
                className="photo archive a480"
                src="/cksi/medium-480.jpg"
                alt="A smile above a Sickle Cell Fighter sign."
                width="1638"
                height="2048"
                decoding="async"
                loading="lazy"
              />
              <div>
                <div className="eyebrow">Next album</div>
                <h3>A day in Iwaya{" "}<ArrowUpRightIcon width="20" height="20" /></h3>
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
