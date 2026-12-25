/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, Grid2x2Icon, ImagesIcon, Maximize2Icon, XIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function WalkPage() {
  return (
    <>
      <div className="journal parade">
        <div className="album-top wrap">
          <Link className="back" href="/gallery"><ArrowLeftIcon />{" "}All albums</Link>
          <span>Photo essay &nbsp; 01 / 07</span>
        </div>
        {" "}
        <section className="folio-open wrap">
          <div className="folio-copy">
            <div className="eyebrow">Red Umbrella Walk · Lagos · 22 June 2024</div>
            <h1>
              Under the
              {" "}
              <em>red umbrella.</em>
            </h1>
            <p>
              Red umbrellas filled the street as CKSI joined other sickle cell advocates in Lagos. Look closely at the signs passing from hand to hand.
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
                aria-label="Open 1 of 17. Along the route, a line of red umbrellas."
              >
                <img
                  className="photo archive a207"
                  src="/cksi/medium-207.jpg"
                  alt="Along the route, a line of red umbrellas."
                  width="2048"
                  height="1638"
                  decoding="async"
                  loading="eager"
                  data-full="/cksi/archive-207.jpg"
                />
                <span><Maximize2Icon /></span>
              </button>
              <figcaption>
                <span>01 / 17</span>
                Along the route, a line of red umbrellas.
              </figcaption>
            </figure>
            <div className="stamp-art">
              <img className="print print-umbrella" src="/cksi/umbrella.svg" alt="" />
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
              <div className="eyebrow">01 &nbsp; / &nbsp; Before the walk</div>
              <h2>The coalition gathers.</h2>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s1">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 2 of 17. The coalition gathers behind its banner in Lagos."
                >
                  <img
                    className="photo archive a179"
                    src="/cksi/medium-179.jpg"
                    alt="The coalition gathers behind its banner in Lagos."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-179.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>02 / 17</span>
                  The coalition gathers behind its banner in Lagos.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s2">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 3 of 17. Two walkers share messages about stigma and sickle cell."
                >
                  <img
                    className="photo archive a204"
                    src="/cksi/medium-204.jpg"
                    alt="Two walkers share messages about stigma and sickle cell."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-204.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>03 / 17</span>
                  Two walkers share messages about stigma and sickle cell.
                </figcaption>
              </figure>
              <figure className="frame-shot s3">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 4 of 17. A blue CKSI leaflet catches the light beneath a red umbrella."
                >
                  <img
                    className="photo archive a195"
                    src="/cksi/medium-195.jpg"
                    alt="A blue CKSI leaflet catches the light beneath a red umbrella."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-195.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>04 / 17</span>
                  A blue CKSI leaflet catches the light beneath a red umbrella.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s4">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 5 of 17. A group walks together beneath a row of red umbrellas."
                >
                  <img
                    className="photo archive a193"
                    src="/cksi/medium-193.jpg"
                    alt="A group walks together beneath a row of red umbrellas."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-193.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>05 / 17</span>
                  A group walks together beneath a row of red umbrellas.
                </figcaption>
              </figure>
              <figure className="frame-shot s5">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 6 of 17. A wave between two red umbrellas."
                >
                  <img
                    className="photo archive a226"
                    src="/cksi/medium-226.jpg"
                    alt="A wave between two red umbrellas."
                    width="1925"
                    height="1540"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-226.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>06 / 17</span>
                  A wave between two red umbrellas.
                </figcaption>
              </figure>
            </div>
          </section>
          <div className="essay-note ">
            <img className="print print-megaphone" src="/cksi/megaphone.svg" alt="" />
            <div>
              <div className="eyebrow">From the day</div>
              <h2>
                Three words
                {" "}
                <em>on the street.</em>
              </h2>
            </div>
            <div>
              <p id="film-desc">
                “Stop the stigma.” You can read it on a placard at the front of the walk and again beside a blue CKSI leaflet. A message meant for the street also belongs at school, at work and at home.
              </p>
              <Link href="/work" className="textlink">
                <span>Explore CKSI’s advocacy</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">02 &nbsp; / &nbsp; On the route</div>
              <h2>Voices from the street.</h2>
            </div>
            <div className="pair">
              <figure className="frame-shot s6">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 7 of 17. A voice from the open window of a passing car."
                >
                  <img
                    className="photo archive a187"
                    src="/cksi/medium-187.jpg"
                    alt="A voice from the open window of a passing car."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-187.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>07 / 17</span>
                  A voice from the open window of a passing car.
                </figcaption>
              </figure>
              <figure className="frame-shot s7">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 8 of 17. An advocate speaks into a microphone beside a yellow wall."
                >
                  <img
                    className="photo archive a186"
                    src="/cksi/medium-186.jpg"
                    alt="An advocate speaks into a microphone beside a yellow wall."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-186.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>08 / 17</span>
                  An advocate speaks into a microphone beside a yellow wall.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s8">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 9 of 17. A campaign sign rises above the umbrellas."
                >
                  <img
                    className="photo archive a235"
                    src="/cksi/medium-235.jpg"
                    alt="A campaign sign rises above the umbrellas."
                    width="1862"
                    height="1490"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-235.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>09 / 17</span>
                  A campaign sign rises above the umbrellas.
                </figcaption>
              </figure>
              <figure className="frame-shot s9">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 10 of 17. A walker carries a Sickle Cell Fighter sign beside a yellow bus."
                >
                  <img
                    className="photo archive a190"
                    src="/cksi/medium-190.jpg"
                    alt="A walker carries a Sickle Cell Fighter sign beside a yellow bus."
                    width="2048"
                    height="1639"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-190.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>10 / 17</span>
                  A walker carries a Sickle Cell Fighter sign beside a yellow bus.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s10">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 11 of 17. The microphone passes to a speaker in a striped hat."
                >
                  <img
                    className="photo archive a244"
                    src="/cksi/medium-244.jpg"
                    alt="The microphone passes to a speaker in a striped hat."
                    width="1496"
                    height="1870"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-244.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>11 / 17</span>
                  The microphone passes to a speaker in a striped hat.
                </figcaption>
              </figure>
              <figure className="frame-shot s11">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 12 of 17. Two advocates walk side by side with a sign and a CKSI leaflet."
                >
                  <img
                    className="photo archive a239"
                    src="/cksi/medium-239.jpg"
                    alt="Two advocates walk side by side with a sign and a CKSI leaflet."
                    width="2048"
                    height="1639"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-239.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>12 / 17</span>
                  Two advocates walk side by side with a sign and a CKSI leaflet.
                </figcaption>
              </figure>
            </div>
          </section>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">03 &nbsp; / &nbsp; Between umbrellas</div>
              <h2>Faces of the walk.</h2>
            </div>
            <div className="pair">
              <figure className="frame-shot s12">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 13 of 17. A pause in the shade of an umbrella."
                >
                  <img
                    className="photo archive a215"
                    src="/cksi/medium-215.jpg"
                    alt="A pause in the shade of an umbrella."
                    width="1576"
                    height="1970"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-215.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>13 / 17</span>
                  A pause in the shade of an umbrella.
                </figcaption>
              </figure>
              <figure className="frame-shot s13">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 14 of 17. A participant holds a CKSI leaflet against her red shirt."
                >
                  <img
                    className="photo archive a248"
                    src="/cksi/medium-248.jpg"
                    alt="A participant holds a CKSI leaflet against her red shirt."
                    width="1313"
                    height="1641"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-248.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>14 / 17</span>
                  A participant holds a CKSI leaflet against her red shirt.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s14">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 15 of 17. Two walkers smile and raise their hands under a shared umbrella."
                >
                  <img
                    className="photo archive a214"
                    src="/cksi/medium-214.jpg"
                    alt="Two walkers smile and raise their hands under a shared umbrella."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-214.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>15 / 17</span>
                  Two walkers smile and raise their hands under a shared umbrella.
                </figcaption>
              </figure>
              <figure className="frame-shot s15">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 16 of 17. A walker holds a folded umbrella and a campaign placard."
                >
                  <img
                    className="photo archive a241"
                    src="/cksi/medium-241.jpg"
                    alt="A walker holds a folded umbrella and a campaign placard."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-241.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>16 / 17</span>
                  A walker holds a folded umbrella and a campaign placard.
                </figcaption>
              </figure>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s16">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 17 of 17. Walkers gather in the sunshine with their umbrellas held high."
                >
                  <img
                    className="photo archive a181"
                    src="/cksi/medium-181.jpg"
                    alt="Walkers gather in the sunshine with their umbrellas held high."
                    width="2048"
                    height="1365"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-181.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>17 / 17</span>
                  Walkers gather in the sunshine with their umbrellas held high.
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
              aria-label="Photo 1. Along the route, a line of red umbrellas."
            >
              <img
                className="photo archive a207"
                src="/cksi/thumb-207.jpg"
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
              aria-label="Photo 2. The coalition gathers behind its banner in Lagos."
            >
              <img
                className="photo archive a179"
                src="/cksi/thumb-179.jpg"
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
              aria-label="Photo 3. Two walkers share messages about stigma and sickle cell."
            >
              <img
                className="photo archive a204"
                src="/cksi/thumb-204.jpg"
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
              aria-label="Photo 4. A blue CKSI leaflet catches the light beneath a red umbrella."
            >
              <img
                className="photo archive a195"
                src="/cksi/thumb-195.jpg"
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
              aria-label="Photo 5. A group walks together beneath a row of red umbrellas."
            >
              <img
                className="photo archive a193"
                src="/cksi/thumb-193.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button type="button" data-position="5" aria-label="Photo 6. A wave between two red umbrellas.">
              <img
                className="photo archive a226"
                src="/cksi/thumb-226.jpg"
                alt=""
                width="1925"
                height="1540"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="6"
              aria-label="Photo 7. A voice from the open window of a passing car."
            >
              <img
                className="photo archive a187"
                src="/cksi/thumb-187.jpg"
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
              aria-label="Photo 8. An advocate speaks into a microphone beside a yellow wall."
            >
              <img
                className="photo archive a186"
                src="/cksi/thumb-186.jpg"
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
              aria-label="Photo 9. A campaign sign rises above the umbrellas."
            >
              <img
                className="photo archive a235"
                src="/cksi/thumb-235.jpg"
                alt=""
                width="1862"
                height="1490"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="9"
              aria-label="Photo 10. A walker carries a Sickle Cell Fighter sign beside a yellow bus."
            >
              <img
                className="photo archive a190"
                src="/cksi/thumb-190.jpg"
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
              aria-label="Photo 11. The microphone passes to a speaker in a striped hat."
            >
              <img
                className="photo archive a244"
                src="/cksi/thumb-244.jpg"
                alt=""
                width="1496"
                height="1870"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="11"
              aria-label="Photo 12. Two advocates walk side by side with a sign and a CKSI leaflet."
            >
              <img
                className="photo archive a239"
                src="/cksi/thumb-239.jpg"
                alt=""
                width="2048"
                height="1639"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="12"
              aria-label="Photo 13. A pause in the shade of an umbrella."
            >
              <img
                className="photo archive a215"
                src="/cksi/thumb-215.jpg"
                alt=""
                width="1576"
                height="1970"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="13"
              aria-label="Photo 14. A participant holds a CKSI leaflet against her red shirt."
            >
              <img
                className="photo archive a248"
                src="/cksi/thumb-248.jpg"
                alt=""
                width="1313"
                height="1641"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="14"
              aria-label="Photo 15. Two walkers smile and raise their hands under a shared umbrella."
            >
              <img
                className="photo archive a214"
                src="/cksi/thumb-214.jpg"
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
              aria-label="Photo 16. A walker holds a folded umbrella and a campaign placard."
            >
              <img
                className="photo archive a241"
                src="/cksi/thumb-241.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="16"
              aria-label="Photo 17. Walkers gather in the sunshine with their umbrellas held high."
            >
              <img
                className="photo archive a181"
                src="/cksi/thumb-181.jpg"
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
            <Link className="album-ref" href="/gallery/albums/igando">
              <img
                className="photo archive a379"
                src="/cksi/medium-379.jpg"
                alt="A pair of campaign signs across the desks."
                width="2048"
                height="1303"
                decoding="async"
                loading="lazy"
              />
              <div>
                <div className="eyebrow">Next album</div>
                <h3>A sign in Igando{" "}<ArrowUpRightIcon width="20" height="20" /></h3>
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
