/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, Grid2x2Icon, ImagesIcon, Maximize2Icon, PlayIcon, XIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function IwayaPage() {
  return (
    <>
      <div className="journal square">
        <div className="album-top wrap">
          <Link className="back" href="/gallery"><ArrowLeftIcon />{" "}All albums</Link>
          <span>Photo essay &nbsp; 03 / 07</span>
        </div>
        {" "}
        <section className="folio-open wrap">
          <div className="folio-copy">
            <div className="eyebrow">Iwaya, Lagos · 25 May 2025</div>
            <h1>
              A day
              {" "}
              <em>in Iwaya.</em>
            </h1>
            <p>
              “Do you know your genotype?” A blue card put the question to residents gathered under a tent in Iwaya.
            </p>
            <div className="actions">
              <button type="button" className="btn open-viewer"><ImagesIcon />View 15 photos</button>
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
                aria-label="Open 1 of 15. A participant holds up the question on a blue card."
              >
                <img
                  className="photo archive a486"
                  src="/cksi/medium-486.jpg"
                  alt="A participant holds up the question on a blue card."
                  width="1638"
                  height="2048"
                  decoding="async"
                  loading="eager"
                  data-full="/cksi/archive-486.jpg"
                />
                <span><Maximize2Icon /></span>
              </button>
              <figcaption>
                <span>01 / 15</span>
                A participant holds up the question on a blue card.
              </figcaption>
            </figure>
            <div className="stamp-art">
              <img className="print print-counselling" src="/cksi/counselling.svg" alt="" />
            </div>
          </div>
        </section>
        <div className="wrap photo-switch" id="essay">
          <div>15 photos &nbsp; · &nbsp; 1 short film</div>
          <button type="button" className="grid-toggle" aria-pressed="false">
            <Grid2x2Icon />
            <span>Show photo grid</span>
          </button>
        </div>
        <div className="wrap essay-body">
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">01 &nbsp; / &nbsp; An open tent</div>
              <h2>Taking a seat.</h2>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s1">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 2 of 15. Neighbours take their seats beneath the Iwaya canopy."
                >
                  <img
                    className="photo archive a433"
                    src="/cksi/medium-433.jpg"
                    alt="Neighbours take their seats beneath the Iwaya canopy."
                    width="1920"
                    height="1080"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-433.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>02 / 15</span>
                  Neighbours take their seats beneath the Iwaya canopy.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s2">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 3 of 15. A view across the rows of chairs under the canopy."
                >
                  <img
                    className="photo archive a484"
                    src="/cksi/medium-484.jpg"
                    alt="A view across the rows of chairs under the canopy."
                    width="1440"
                    height="1795"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-484.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>03 / 15</span>
                  A view across the rows of chairs under the canopy.
                </figcaption>
              </figure>
              <figure className="frame-shot s3">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 4 of 15. Testing supplies and blue information cards laid out together."
                >
                  <img
                    className="photo archive a450"
                    src="/cksi/medium-450.jpg"
                    alt="Testing supplies and blue information cards laid out together."
                    width="2048"
                    height="1536"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-450.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>04 / 15</span>
                  Testing supplies and blue information cards laid out together.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s4">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 5 of 15. Applause from the audience under the tent."
                >
                  <img
                    className="photo archive a481"
                    src="/cksi/medium-481.jpg"
                    alt="Applause from the audience under the tent."
                    width="1639"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-481.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>05 / 15</span>
                  Applause from the audience under the tent.
                </figcaption>
              </figure>
              <figure className="frame-shot s5">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 6 of 15. A listener smiles during the session."
                >
                  <img
                    className="photo archive a489"
                    src="/cksi/medium-489.jpg"
                    alt="A listener smiles during the session."
                    width="1638"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-489.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>06 / 15</span>
                  A listener smiles during the session.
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
                poster="/cksi/tent.jpg"
                src="/cksi/tent.mp4"
                aria-label="Under the canopy"
                aria-describedby="footage"
              />
            </div>
            <div>
              <div className="eyebrow">Short film &nbsp; / &nbsp; 10 seconds · Silent</div>
              <h2>Under the canopy.</h2>
              <p id="footage">
                A view through the crowd, a conversation at the front of the tent and the team preparing supplies at the screening table.
              </p>
            </div>
          </section>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">02 &nbsp; / &nbsp; In the audience</div>
              <h2>A question on a card.</h2>
            </div>
            <div className="pair">
              <figure className="frame-shot s6">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 7 of 15. A woman in a white head wrap turns towards the speaker."
                >
                  <img
                    className="photo archive a490"
                    src="/cksi/medium-490.jpg"
                    alt="A woman in a white head wrap turns towards the speaker."
                    width="1639"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-490.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>07 / 15</span>
                  A woman in a white head wrap turns towards the speaker.
                </figcaption>
              </figure>
              <figure className="frame-shot s7">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 8 of 15. A participant shows the blue card asking about genotype."
                >
                  <img
                    className="photo archive a477"
                    src="/cksi/medium-477.jpg"
                    alt="A participant shows the blue card asking about genotype."
                    width="1638"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-477.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>08 / 15</span>
                  A participant shows the blue card asking about genotype.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s8">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 9 of 15. A speaker smiles as she holds the microphone."
                >
                  <img
                    className="photo archive a497"
                    src="/cksi/medium-497.jpg"
                    alt="A speaker smiles as she holds the microphone."
                    width="1440"
                    height="1795"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-497.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>09 / 15</span>
                  A speaker smiles as she holds the microphone.
                </figcaption>
              </figure>
              <figure className="frame-shot s9">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 10 of 15. A young participant holds the blue genotype card."
                >
                  <img
                    className="photo archive a483"
                    src="/cksi/medium-483.jpg"
                    alt="A young participant holds the blue genotype card."
                    width="1638"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-483.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>10 / 15</span>
                  A young participant holds the blue genotype card.
                </figcaption>
              </figure>
            </div>
          </section>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">03 &nbsp; / &nbsp; One to one</div>
              <h2>At the screening table.</h2>
            </div>
            <div className="pair">
              <figure className="frame-shot s10">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 11 of 15. A health worker and a visitor at the screening table."
                >
                  <img
                    className="photo archive a472"
                    src="/cksi/medium-472.jpg"
                    alt="A health worker and a visitor at the screening table."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-472.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>11 / 15</span>
                  A health worker and a visitor at the screening table.
                </figcaption>
              </figure>
              <figure className="frame-shot s11">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 12 of 15. A health worker prepares for a screening in Iwaya."
                >
                  <img
                    className="photo archive a485"
                    src="/cksi/medium-485.jpg"
                    alt="A health worker prepares for a screening in Iwaya."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-485.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>12 / 15</span>
                  A health worker prepares for a screening in Iwaya.
                </figcaption>
              </figure>
            </div>
            <div className="pair">
              <figure className="frame-shot s12">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 13 of 15. A conversation at the screening table in Iwaya."
                >
                  <img
                    className="photo archive a467"
                    src="/cksi/medium-467.jpg"
                    alt="A conversation at the screening table in Iwaya."
                    width="1638"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-467.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>13 / 15</span>
                  A conversation at the screening table in Iwaya.
                </figcaption>
              </figure>
              <figure className="frame-shot s13">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 14 of 15. A member of the team seated at the screening table."
                >
                  <img
                    className="photo archive a488"
                    src="/cksi/medium-488.jpg"
                    alt="A member of the team seated at the screening table."
                    width="1638"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-488.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>14 / 15</span>
                  A member of the team seated at the screening table.
                </figcaption>
              </figure>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s14">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 15 of 15. A group of young participants shares the campaign signs outside."
                >
                  <img
                    className="photo archive a476"
                    src="/cksi/medium-476.jpg"
                    alt="A group of young participants shares the campaign signs outside."
                    width="2048"
                    height="1638"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-476.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>15 / 15</span>
                  A group of young participants shares the campaign signs outside.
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
              aria-label="Photo 1. A participant holds up the question on a blue card."
            >
              <img
                className="photo archive a486"
                src="/cksi/thumb-486.jpg"
                alt=""
                width="1638"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="1"
              aria-label="Photo 2. Neighbours take their seats beneath the Iwaya canopy."
            >
              <img
                className="photo archive a433"
                src="/cksi/thumb-433.jpg"
                alt=""
                width="1920"
                height="1080"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="2"
              aria-label="Photo 3. A view across the rows of chairs under the canopy."
            >
              <img
                className="photo archive a484"
                src="/cksi/thumb-484.jpg"
                alt=""
                width="1440"
                height="1795"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="3"
              aria-label="Photo 4. Testing supplies and blue information cards laid out together."
            >
              <img
                className="photo archive a450"
                src="/cksi/thumb-450.jpg"
                alt=""
                width="2048"
                height="1536"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="4"
              aria-label="Photo 5. Applause from the audience under the tent."
            >
              <img
                className="photo archive a481"
                src="/cksi/thumb-481.jpg"
                alt=""
                width="1639"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="5"
              aria-label="Photo 6. A listener smiles during the session."
            >
              <img
                className="photo archive a489"
                src="/cksi/thumb-489.jpg"
                alt=""
                width="1638"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="6"
              aria-label="Photo 7. A woman in a white head wrap turns towards the speaker."
            >
              <img
                className="photo archive a490"
                src="/cksi/thumb-490.jpg"
                alt=""
                width="1639"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="7"
              aria-label="Photo 8. A participant shows the blue card asking about genotype."
            >
              <img
                className="photo archive a477"
                src="/cksi/thumb-477.jpg"
                alt=""
                width="1638"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="8"
              aria-label="Photo 9. A speaker smiles as she holds the microphone."
            >
              <img
                className="photo archive a497"
                src="/cksi/thumb-497.jpg"
                alt=""
                width="1440"
                height="1795"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="9"
              aria-label="Photo 10. A young participant holds the blue genotype card."
            >
              <img
                className="photo archive a483"
                src="/cksi/thumb-483.jpg"
                alt=""
                width="1638"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="10"
              aria-label="Photo 11. A health worker and a visitor at the screening table."
            >
              <img
                className="photo archive a472"
                src="/cksi/thumb-472.jpg"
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
              aria-label="Photo 12. A health worker prepares for a screening in Iwaya."
            >
              <img
                className="photo archive a485"
                src="/cksi/thumb-485.jpg"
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
              aria-label="Photo 13. A conversation at the screening table in Iwaya."
            >
              <img
                className="photo archive a467"
                src="/cksi/thumb-467.jpg"
                alt=""
                width="1638"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="13"
              aria-label="Photo 14. A member of the team seated at the screening table."
            >
              <img
                className="photo archive a488"
                src="/cksi/thumb-488.jpg"
                alt=""
                width="1638"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="14"
              aria-label="Photo 15. A group of young participants shares the campaign signs outside."
            >
              <img
                className="photo archive a476"
                src="/cksi/thumb-476.jpg"
                alt=""
                width="2048"
                height="1638"
                decoding="async"
                loading="lazy"
              />
            </button>
          </div>
        </dialog>
        <section className="nextspread">
          <div className="wrap">
            <Link className="album-ref" href="/gallery/albums/yaba">
              <img
                className="photo archive a702"
                src="/cksi/medium-702.jpg"
                alt="A handshake at the front of the classroom."
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
              <div>
                <div className="eyebrow">Next album</div>
                <h3>A classroom in Yaba{" "}<ArrowUpRightIcon width="20" height="20" /></h3>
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
