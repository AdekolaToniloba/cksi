/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, Grid2x2Icon, ImagesIcon, Maximize2Icon, PlayIcon, XIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function YabaPage() {
  return (
    <>
      <div className="journal classroom">
        <div className="album-top wrap">
          <Link className="back" href="/gallery"><ArrowLeftIcon />{" "}All albums</Link>
          <span>Photo essay &nbsp; 04 / 07</span>
        </div>
        {" "}
        <section className="folio-open wrap">
          <div className="folio-copy">
            <div className="eyebrow">Red Campus Tour · Yaba</div>
            <h1>
              A classroom
              {" "}
              <em>in Yaba.</em>
            </h1>
            <p>
              At the College of Health Technology, a student stands up between rows of wooden desks. For a moment, the whole class turns to listen.
            </p>
            <div className="actions">
              <button type="button" className="btn open-viewer"><ImagesIcon />View 16 photos</button>
              <a href="#film" className="textlink">
                <span>Watch film</span>
                <PlayIcon />
              </a>
            </div>
          </div>
          <div className="front-photo">
            <figure className="frame-shot s0">
              <button
                type="button"
                className="shot"
                aria-label="Open 1 of 16. A student stands to speak between the wooden desks."
              >
                <img
                  className="photo archive a721"
                  src="/cksi/medium-721.jpg"
                  alt="A student stands to speak between the wooden desks."
                  width="2048"
                  height="1366"
                  decoding="async"
                  loading="eager"
                  data-full="/cksi/archive-721.jpg"
                />
                <span><Maximize2Icon /></span>
              </button>
              <figcaption>
                <span>01 / 16</span>
                A student stands to speak between the wooden desks.
              </figcaption>
            </figure>
            <div className="stamp-art">
              <img className="print print-families" src="/cksi/families.svg" alt="" />
            </div>
          </div>
        </section>
        <div className="wrap photo-switch" id="essay">
          <div>16 photos &nbsp; · &nbsp; 1 short film</div>
          <button type="button" className="grid-toggle" aria-pressed="false">
            <Grid2x2Icon />
            <span>Show photo grid</span>
          </button>
        </div>
        <div className="wrap essay-body">
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">01 &nbsp; / &nbsp; At the college</div>
              <h2>Through the courtyard.</h2>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s1">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 2 of 16. Four visitors walk together through the courtyard."
                >
                  <img
                    className="photo archive a690"
                    src="/cksi/medium-690.jpg"
                    alt="Four visitors walk together through the courtyard."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-690.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>02 / 16</span>
                  Four visitors walk together through the courtyard.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s2">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 3 of 16. The hosts welcome the visiting team."
                >
                  <img
                    className="photo archive a686"
                    src="/cksi/medium-686.jpg"
                    alt="The hosts welcome the visiting team."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-686.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>03 / 16</span>
                  The hosts welcome the visiting team.
                </figcaption>
              </figure>
              <figure className="frame-shot s3">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 4 of 16. The hosts and visitors meet before the classroom session."
                >
                  <img
                    className="photo archive a684"
                    src="/cksi/medium-684.jpg"
                    alt="The hosts and visitors meet before the classroom session."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-684.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>04 / 16</span>
                  The hosts and visitors meet before the classroom session.
                </figcaption>
              </figure>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s4">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 5 of 16. From the back row, the full length of the classroom."
                >
                  <img
                    className="photo archive a722"
                    src="/cksi/medium-722.jpg"
                    alt="From the back row, the full length of the classroom."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-722.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>05 / 16</span>
                  From the back row, the full length of the classroom.
                </figcaption>
              </figure>
            </div>
          </section>
          <section className="story-film" id="film">
            <div className="film-window">
              <video
                playsInline
                preload="none"
                controls
                muted
                poster="/cksi/classroom.jpg"
                src="/cksi/classroom.mp4"
                aria-label="When the room joins in"
                aria-describedby="footage"
              />
            </div>
            <div>
              <div className="eyebrow">Short film &nbsp; / &nbsp; 12 seconds · Silent</div>
              <h2>When the room joins in.</h2>
              <p id="footage">
                A camera moves across the supplies. A visitor holds up a handout, then students rise between the desks with their arms in the air.
              </p>
            </div>
          </section>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">02 &nbsp; / &nbsp; In the classroom</div>
              <h2>A turn at the microphone.</h2>
            </div>
            <div className="pair">
              <figure className="frame-shot s5">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 6 of 16. A speaker shows the classroom a printed handout."
                >
                  <img
                    className="photo archive a713"
                    src="/cksi/medium-713.jpg"
                    alt="A speaker shows the classroom a printed handout."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-713.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>06 / 16</span>
                  A speaker shows the classroom a printed handout.
                </figcaption>
              </figure>
              <figure className="frame-shot s6">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 7 of 16. A view of the speakers over the heads of the audience."
                >
                  <img
                    className="photo archive a720"
                    src="/cksi/medium-720.jpg"
                    alt="A view of the speakers over the heads of the audience."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-720.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>07 / 16</span>
                  A view of the speakers over the heads of the audience.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s7">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 8 of 16. A participant listens in the light from the windows."
                >
                  <img
                    className="photo archive a729"
                    src="/cksi/medium-729.jpg"
                    alt="A participant listens in the light from the windows."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-729.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>08 / 16</span>
                  A participant listens in the light from the windows.
                </figcaption>
              </figure>
              <figure className="frame-shot s8">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 9 of 16. A round of applause from the front row."
                >
                  <img
                    className="photo archive a730"
                    src="/cksi/medium-730.jpg"
                    alt="A round of applause from the front row."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-730.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>09 / 16</span>
                  A round of applause from the front row.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s9">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 10 of 16. Two students share a message beside the classroom window."
                >
                  <img
                    className="photo archive a725"
                    src="/cksi/medium-725.jpg"
                    alt="Two students share a message beside the classroom window."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-725.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>10 / 16</span>
                  Two students share a message beside the classroom window.
                </figcaption>
              </figure>
              <figure className="frame-shot s10">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 11 of 16. The camera operator follows the conversation."
                >
                  <img
                    className="photo archive a727"
                    src="/cksi/medium-727.jpg"
                    alt="The camera operator follows the conversation."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-727.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>11 / 16</span>
                  The camera operator follows the conversation.
                </figcaption>
              </figure>
            </div>
          </section>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">03 &nbsp; / &nbsp; After the talk</div>
              <h2>Around the table.</h2>
            </div>
            <div className="pair">
              <figure className="frame-shot s11">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 12 of 16. A conversation across the outreach table by the windows."
                >
                  <img
                    className="photo archive a692"
                    src="/cksi/medium-692.jpg"
                    alt="A conversation across the outreach table by the windows."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-692.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>12 / 16</span>
                  A conversation across the outreach table by the windows.
                </figcaption>
              </figure>
              <figure className="frame-shot s12">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 13 of 16. A student takes a seat opposite the team."
                >
                  <img
                    className="photo archive a693"
                    src="/cksi/medium-693.jpg"
                    alt="A student takes a seat opposite the team."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-693.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>13 / 16</span>
                  A student takes a seat opposite the team.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s13">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 14 of 16. Two visitors display a blue card at the tour banner."
                >
                  <img
                    className="photo archive a694"
                    src="/cksi/medium-694.jpg"
                    alt="Two visitors display a blue card at the tour banner."
                    width="1138"
                    height="1707"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-694.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>14 / 16</span>
                  Two visitors display a blue card at the tour banner.
                </figcaption>
              </figure>
              <figure className="frame-shot s14">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 15 of 16. A pair of smiles at the end of the visit."
                >
                  <img
                    className="photo archive a696"
                    src="/cksi/medium-696.jpg"
                    alt="A pair of smiles at the end of the visit."
                    width="1138"
                    height="1707"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-696.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>15 / 16</span>
                  A pair of smiles at the end of the visit.
                </figcaption>
              </figure>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s15">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 16 of 16. Students and visitors hold their placards for a group picture."
                >
                  <img
                    className="photo archive a705"
                    src="/cksi/medium-705.jpg"
                    alt="Students and visitors hold their placards for a group picture."
                    width="2048"
                    height="1366"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-705.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>16 / 16</span>
                  Students and visitors hold their placards for a group picture.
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
              aria-label="Photo 1. A student stands to speak between the wooden desks."
            >
              <img
                className="photo archive a721"
                src="/cksi/thumb-721.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="1"
              aria-label="Photo 2. Four visitors walk together through the courtyard."
            >
              <img
                className="photo archive a690"
                src="/cksi/thumb-690.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button type="button" data-position="2" aria-label="Photo 3. The hosts welcome the visiting team.">
              <img
                className="photo archive a686"
                src="/cksi/thumb-686.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="3"
              aria-label="Photo 4. The hosts and visitors meet before the classroom session."
            >
              <img
                className="photo archive a684"
                src="/cksi/thumb-684.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="4"
              aria-label="Photo 5. From the back row, the full length of the classroom."
            >
              <img
                className="photo archive a722"
                src="/cksi/thumb-722.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="5"
              aria-label="Photo 6. A speaker shows the classroom a printed handout."
            >
              <img
                className="photo archive a713"
                src="/cksi/thumb-713.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="6"
              aria-label="Photo 7. A view of the speakers over the heads of the audience."
            >
              <img
                className="photo archive a720"
                src="/cksi/thumb-720.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="7"
              aria-label="Photo 8. A participant listens in the light from the windows."
            >
              <img
                className="photo archive a729"
                src="/cksi/thumb-729.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="8"
              aria-label="Photo 9. A round of applause from the front row."
            >
              <img
                className="photo archive a730"
                src="/cksi/thumb-730.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="9"
              aria-label="Photo 10. Two students share a message beside the classroom window."
            >
              <img
                className="photo archive a725"
                src="/cksi/thumb-725.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="10"
              aria-label="Photo 11. The camera operator follows the conversation."
            >
              <img
                className="photo archive a727"
                src="/cksi/thumb-727.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="11"
              aria-label="Photo 12. A conversation across the outreach table by the windows."
            >
              <img
                className="photo archive a692"
                src="/cksi/thumb-692.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="12"
              aria-label="Photo 13. A student takes a seat opposite the team."
            >
              <img
                className="photo archive a693"
                src="/cksi/thumb-693.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="13"
              aria-label="Photo 14. Two visitors display a blue card at the tour banner."
            >
              <img
                className="photo archive a694"
                src="/cksi/thumb-694.jpg"
                alt=""
                width="1138"
                height="1707"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="14"
              aria-label="Photo 15. A pair of smiles at the end of the visit."
            >
              <img
                className="photo archive a696"
                src="/cksi/thumb-696.jpg"
                alt=""
                width="1138"
                height="1707"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="15"
              aria-label="Photo 16. Students and visitors hold their placards for a group picture."
            >
              <img
                className="photo archive a705"
                src="/cksi/thumb-705.jpg"
                alt=""
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
            </button>
          </div>
        </dialog>
        <section className="nextspread">
          <div className="wrap">
            <Link className="album-ref" href="/gallery/albums/lasu">
              <img
                className="photo archive a257"
                src="/cksi/medium-257.jpg"
                alt="Guests stand by the LASU Radio studio wall."
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
              <div>
                <div className="eyebrow">Next album</div>
                <h3>On air at LASU{" "}<ArrowUpRightIcon width="20" height="20" /></h3>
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
