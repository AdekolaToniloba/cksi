/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, Grid2x2Icon, ImagesIcon, Maximize2Icon, XIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function LasuPage() {
  return (
    <>
      <div className="journal waves">
        <div className="album-top wrap">
          <Link className="back" href="/gallery"><ArrowLeftIcon />{" "}All albums</Link>
          <span>Photo essay &nbsp; 05 / 07</span>
        </div>
        {" "}
        <section className="folio-open wrap">
          <div className="folio-copy">
            <div className="eyebrow">Red Campus Tour · Lagos State University</div>
            <h1>
              On air
              {" "}
              <em>at LASU.</em>
            </h1>
            <p>
              A microphone in the radio studio, then a sign held high in a lecture hall. Two ways to start a conversation about sickle cell on campus.
            </p>
            <div className="actions">
              <button type="button" className="btn open-viewer"><ImagesIcon />View 14 photos</button>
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
                aria-label="Open 1 of 14. Headphones on at the LASU Radio microphone."
              >
                <img
                  className="photo archive a262"
                  src="/cksi/medium-262.jpg"
                  alt="Headphones on at the LASU Radio microphone."
                  width="2048"
                  height="1365"
                  decoding="async"
                  loading="eager"
                  data-full="/cksi/archive-262.jpg"
                />
                <span><Maximize2Icon /></span>
              </button>
              <figcaption>
                <span>01 / 14</span>
                Headphones on at the LASU Radio microphone.
              </figcaption>
            </figure>
            <div className="stamp-art">
              <img className="print print-radio" src="/cksi/radio.svg" alt="" />
            </div>
          </div>
        </section>
        <div className="wrap photo-switch" id="essay">
          <div>14 photos</div>
          <button type="button" className="grid-toggle" aria-pressed="false">
            <Grid2x2Icon />
            <span>Show photo grid</span>
          </button>
        </div>
        <div className="wrap essay-body">
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">01 &nbsp; / &nbsp; LASU Radio</div>
              <h2>Behind the microphone.</h2>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s1">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 2 of 14. A camera records the interview at LASU Radio."
                >
                  <img
                    className="photo archive a260"
                    src="/cksi/medium-260.jpg"
                    alt="A camera records the interview at LASU Radio."
                    width="2048"
                    height="1463"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-260.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>02 / 14</span>
                  A camera records the interview at LASU Radio.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s2">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 3 of 14. A guest answers a question from the studio microphone."
                >
                  <img
                    className="photo archive a261"
                    src="/cksi/medium-261.jpg"
                    alt="A guest answers a question from the studio microphone."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-261.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>03 / 14</span>
                  A guest answers a question from the studio microphone.
                </figcaption>
              </figure>
              <figure className="frame-shot s3">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 4 of 14. Guests stand by the LASU Radio studio wall."
                >
                  <img
                    className="photo archive a257"
                    src="/cksi/medium-257.jpg"
                    alt="Guests stand by the LASU Radio studio wall."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-257.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>04 / 14</span>
                  Guests stand by the LASU Radio studio wall.
                </figcaption>
              </figure>
            </div>
          </section>
          <div className="essay-note ">
            <img className="print print-megaphone" src="/cksi/megaphone.svg" alt="" />
            <div>
              <div className="eyebrow">From the day</div>
              <h2>
                From the studio
                {" "}
                <em>to the seats.</em>
              </h2>
            </div>
            <div>
              <p id="film-desc">
                At LASU Radio, a camera records the conversation over the presenter’s shoulder. In the lecture hall, a student in the audience picks up the message.
              </p>
              <Link href="/press" className="textlink">
                <span>Explore press coverage</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">02 &nbsp; / &nbsp; The lecture hall</div>
              <h2>Out among the audience.</h2>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s4">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 5 of 14. A view from the front of the lecture theatre."
                >
                  <img
                    className="photo archive a289"
                    src="/cksi/medium-289.jpg"
                    alt="A view from the front of the lecture theatre."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-289.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>05 / 14</span>
                  A view from the front of the lecture theatre.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s5">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 6 of 14. The speaker raises a hand to the lecture hall."
                >
                  <img
                    className="photo archive a279"
                    src="/cksi/medium-279.jpg"
                    alt="The speaker raises a hand to the lecture hall."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-279.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>06 / 14</span>
                  The speaker raises a hand to the lecture hall.
                </figcaption>
              </figure>
              <figure className="frame-shot s6">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 7 of 14. A Know Your Genotype sign rises above the seats."
                >
                  <img
                    className="photo archive a280"
                    src="/cksi/medium-280.jpg"
                    alt="A Know Your Genotype sign rises above the seats."
                    width="2048"
                    height="1639"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-280.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>07 / 14</span>
                  A Know Your Genotype sign rises above the seats.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s7">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 8 of 14. A student in white glasses shares a message from her seat."
                >
                  <img
                    className="photo archive a282"
                    src="/cksi/medium-282.jpg"
                    alt="A student in white glasses shares a message from her seat."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-282.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>08 / 14</span>
                  A student in white glasses shares a message from her seat.
                </figcaption>
              </figure>
              <figure className="frame-shot s8">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 9 of 14. A participant smiles with a printed photo sheet."
                >
                  <img
                    className="photo archive a284"
                    src="/cksi/medium-284.jpg"
                    alt="A participant smiles with a printed photo sheet."
                    width="1638"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-284.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>09 / 14</span>
                  A participant smiles with a printed photo sheet.
                </figcaption>
              </figure>
            </div>
          </section>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">03 &nbsp; / &nbsp; Campus portraits</div>
              <h2>Messages to take home.</h2>
            </div>
            <div className="pair">
              <figure className="frame-shot s9">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 10 of 14. The team holds up placards from the front of the lecture theatre."
                >
                  <img
                    className="photo archive a269"
                    src="/cksi/medium-269.jpg"
                    alt="The team holds up placards from the front of the lecture theatre."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-269.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>10 / 14</span>
                  The team holds up placards from the front of the lecture theatre.
                </figcaption>
              </figure>
              <figure className="frame-shot s10">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 11 of 14. Three participants share a Stop the Stigma placard."
                >
                  <img
                    className="photo archive a271"
                    src="/cksi/medium-271.jpg"
                    alt="Three participants share a Stop the Stigma placard."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-271.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>11 / 14</span>
                  Three participants share a Stop the Stigma placard.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s11">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 12 of 14. Two participants beside the Red Campus Tour banner."
                >
                  <img
                    className="photo archive a278"
                    src="/cksi/medium-278.jpg"
                    alt="Two participants beside the Red Campus Tour banner."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-278.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>12 / 14</span>
                  Two participants beside the Red Campus Tour banner.
                </figcaption>
              </figure>
              <figure className="frame-shot s12">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 13 of 14. Testing supplies set out by the window at LASU."
                >
                  <img
                    className="photo archive a290"
                    src="/cksi/medium-290.jpg"
                    alt="Testing supplies set out by the window at LASU."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-290.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>13 / 14</span>
                  Testing supplies set out by the window at LASU.
                </figcaption>
              </figure>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s13">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 14 of 14. The lecture theatre fills for a group photograph."
                >
                  <img
                    className="photo archive a276"
                    src="/cksi/medium-276.jpg"
                    alt="The lecture theatre fills for a group photograph."
                    width="2048"
                    height="1152"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-276.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>14 / 14</span>
                  The lecture theatre fills for a group photograph.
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
              aria-label="Photo 1. Headphones on at the LASU Radio microphone."
            >
              <img
                className="photo archive a262"
                src="/cksi/thumb-262.jpg"
                alt=""
                width="2048"
                height="1365"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="1"
              aria-label="Photo 2. A camera records the interview at LASU Radio."
            >
              <img
                className="photo archive a260"
                src="/cksi/thumb-260.jpg"
                alt=""
                width="2048"
                height="1463"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="2"
              aria-label="Photo 3. A guest answers a question from the studio microphone."
            >
              <img
                className="photo archive a261"
                src="/cksi/thumb-261.jpg"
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
              aria-label="Photo 4. Guests stand by the LASU Radio studio wall."
            >
              <img
                className="photo archive a257"
                src="/cksi/thumb-257.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="4"
              aria-label="Photo 5. A view from the front of the lecture theatre."
            >
              <img
                className="photo archive a289"
                src="/cksi/thumb-289.jpg"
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
              aria-label="Photo 6. The speaker raises a hand to the lecture hall."
            >
              <img
                className="photo archive a279"
                src="/cksi/thumb-279.jpg"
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
              aria-label="Photo 7. A Know Your Genotype sign rises above the seats."
            >
              <img
                className="photo archive a280"
                src="/cksi/thumb-280.jpg"
                alt=""
                width="2048"
                height="1639"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="7"
              aria-label="Photo 8. A student in white glasses shares a message from her seat."
            >
              <img
                className="photo archive a282"
                src="/cksi/thumb-282.jpg"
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
              aria-label="Photo 9. A participant smiles with a printed photo sheet."
            >
              <img
                className="photo archive a284"
                src="/cksi/thumb-284.jpg"
                alt=""
                width="1638"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="9"
              aria-label="Photo 10. The team holds up placards from the front of the lecture theatre."
            >
              <img
                className="photo archive a269"
                src="/cksi/thumb-269.jpg"
                alt=""
                width="2048"
                height="1365"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="10"
              aria-label="Photo 11. Three participants share a Stop the Stigma placard."
            >
              <img
                className="photo archive a271"
                src="/cksi/thumb-271.jpg"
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
              aria-label="Photo 12. Two participants beside the Red Campus Tour banner."
            >
              <img
                className="photo archive a278"
                src="/cksi/thumb-278.jpg"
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
              aria-label="Photo 13. Testing supplies set out by the window at LASU."
            >
              <img
                className="photo archive a290"
                src="/cksi/thumb-290.jpg"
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
              aria-label="Photo 14. The lecture theatre fills for a group photograph."
            >
              <img
                className="photo archive a276"
                src="/cksi/thumb-276.jpg"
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
            <Link className="album-ref" href="/gallery/albums/unilag">
              <img
                className="photo archive a731"
                src="/cksi/medium-731.jpg"
                alt="Three members of the campus outreach team by the CKSI banner."
                width="2048"
                height="1639"
                decoding="async"
                loading="lazy"
              />
              <div>
                <div className="eyebrow">Next album</div>
                <h3>Testing day at UNILAG{" "}<ArrowUpRightIcon width="20" height="20" /></h3>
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
