/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, Grid2x2Icon, ImagesIcon, Maximize2Icon, PlayIcon, XIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function QuizPage() {
  return (
    <>
      <div className="journal podium">
        <div className="album-top wrap">
          <Link className="back" href="/gallery"><ArrowLeftIcon />{" "}All albums</Link>
          <span>Photo essay &nbsp; 07 / 07</span>
        </div>
        {" "}
        <section className="folio-open wrap">
          <div className="folio-copy">
            <div className="eyebrow">World Sickle Cell Day · Schools</div>
            <h1>
              When students
              {" "}
              <em>take the floor.</em>
            </h1>
            <p>
              Uniforms from different schools fill the hall. At the World Sickle Cell Day quiz and debate, it’s the students who step up to speak.
            </p>
            <div className="actions">
              <button type="button" className="btn open-viewer"><ImagesIcon />View 7 frames</button>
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
                aria-label="Open 1 of 7. Students listen from the audience in their school uniforms."
              >
                <img
                  className="photo archive a56"
                  src="/cksi/medium-56.jpg"
                  alt="Students listen from the audience in their school uniforms."
                  width="1152"
                  height="2048"
                  decoding="async"
                  loading="eager"
                  data-full="/cksi/archive-56.jpg"
                />
                <span><Maximize2Icon /></span>
              </button>
              <figcaption>
                <span>01 / 07</span>
                Students listen from the audience in their school uniforms.
              </figcaption>
            </figure>
            <div className="stamp-art">
              <img className="print print-megaphone" src="/cksi/megaphone.svg" alt="" />
            </div>
          </div>
        </section>
        <div className="wrap photo-switch" id="essay">
          <div>7 frames including film stills &nbsp; · &nbsp; 1 short film</div>
          <button type="button" className="grid-toggle" aria-pressed="false">
            <Grid2x2Icon />
            <span>Show photo grid</span>
          </button>
        </div>
        <div className="wrap essay-body">
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">01 &nbsp; / &nbsp; In the hall</div>
              <h2>From the lectern.</h2>
            </div>
            <div className="pair">
              <figure className="frame-shot s1">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 2 of 7. A speaker addresses the hall from the lectern."
                >
                  <img
                    className="photo archive a135"
                    src="/cksi/medium-135.jpg"
                    alt="A speaker addresses the hall from the lectern."
                    width="1152"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-135.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>02 / 07</span>
                  A speaker addresses the hall from the lectern.
                </figcaption>
              </figure>
              <figure className="frame-shot s2">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 3 of 7. A student takes the floor with a microphone and a page of notes."
                >
                  <img
                    className="photo archive a119"
                    src="/cksi/medium-119.jpg"
                    alt="A student takes the floor with a microphone and a page of notes."
                    width="1152"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-119.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>03 / 07</span>
                  A student takes the floor with a microphone and a page of notes.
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
                poster="/cksi/debate.jpg"
                src="/cksi/debate.mp4"
                aria-label="A turn at the lectern"
                aria-describedby="footage"
              />
            </div>
            <div>
              <div className="eyebrow">Short film &nbsp; / &nbsp; 11 seconds · Silent</div>
              <h2>A turn at the lectern.</h2>
              <p id="footage">
                A speaker introduces the session. A student steps up with notes and a microphone, then the group gathers around a cake.
              </p>
            </div>
          </section>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">02 &nbsp; / &nbsp; On stage</div>
              <h2>A round of applause.</h2>
            </div>
            <div className="pair">
              <figure className="frame-shot s3">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 4 of 7. A round of applause from the panel."
                >
                  <img
                    className="photo archive a121"
                    src="/cksi/medium-121.jpg"
                    alt="A round of applause from the panel."
                    width="1152"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-121.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>04 / 07</span>
                  A round of applause from the panel.
                </figcaption>
              </figure>
              <figure className="frame-shot s4">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 5 of 7. School groups gather for a photograph beneath the stage banner."
                >
                  <img
                    className="photo archive a48"
                    src="/cksi/medium-48.jpg"
                    alt="School groups gather for a photograph beneath the stage banner."
                    width="1152"
                    height="2048"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-48.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>05 / 07</span>
                  School groups gather for a photograph beneath the stage banner.
                </figcaption>
              </figure>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s5">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 6 of 7. Students and organisers hold up messages about sickle cell and stigma."
                >
                  <img
                    className="photo archive a142"
                    src="/cksi/medium-142.jpg"
                    alt="Students and organisers hold up messages about sickle cell and stigma."
                    width="2048"
                    height="1152"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-142.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>06 / 07</span>
                  Students and organisers hold up messages about sickle cell and stigma.
                </figcaption>
              </figure>
            </div>
          </section>
          <section className="chapter">
            <div className="chapter-name">
              <div className="eyebrow">03 &nbsp; / &nbsp; After the debate</div>
              <h2>All the schools together.</h2>
            </div>
            <div className="wide-frame">
              <figure className="frame-shot s6">
                <button
                  type="button"
                  className="shot"
                  aria-label="Open 7 of 7. Students, hosts and guests gather after the school quiz and debate."
                >
                  <img
                    className="photo archive a150"
                    src="/cksi/medium-150.jpg"
                    alt="Students, hosts and guests gather after the school quiz and debate."
                    width="2048"
                    height="1152"
                    decoding="async"
                    loading="lazy"
                    data-full="/cksi/archive-150.jpg"
                  />
                  <span><Maximize2Icon /></span>
                </button>
                <figcaption>
                  <span>07 / 07</span>
                  Students, hosts and guests gather after the school quiz and debate.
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
              aria-label="Photo 1. Students listen from the audience in their school uniforms."
            >
              <img
                className="photo archive a56"
                src="/cksi/thumb-56.jpg"
                alt=""
                width="1152"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="1"
              aria-label="Photo 2. A speaker addresses the hall from the lectern."
            >
              <img
                className="photo archive a135"
                src="/cksi/thumb-135.jpg"
                alt=""
                width="1152"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="2"
              aria-label="Photo 3. A student takes the floor with a microphone and a page of notes."
            >
              <img
                className="photo archive a119"
                src="/cksi/thumb-119.jpg"
                alt=""
                width="1152"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button type="button" data-position="3" aria-label="Photo 4. A round of applause from the panel.">
              <img
                className="photo archive a121"
                src="/cksi/thumb-121.jpg"
                alt=""
                width="1152"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="4"
              aria-label="Photo 5. School groups gather for a photograph beneath the stage banner."
            >
              <img
                className="photo archive a48"
                src="/cksi/thumb-48.jpg"
                alt=""
                width="1152"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="5"
              aria-label="Photo 6. Students and organisers hold up messages about sickle cell and stigma."
            >
              <img
                className="photo archive a142"
                src="/cksi/thumb-142.jpg"
                alt=""
                width="2048"
                height="1152"
                decoding="async"
                loading="lazy"
              />
            </button>
            <button
              type="button"
              data-position="6"
              aria-label="Photo 7. Students, hosts and guests gather after the school quiz and debate."
            >
              <img
                className="photo archive a150"
                src="/cksi/thumb-150.jpg"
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
            <Link className="album-ref" href="/gallery/albums/walk">
              <img
                className="photo archive a191"
                src="/cksi/medium-191.jpg"
                alt="A walker raises an umbrella as a bus passes."
                width="2048"
                height="1639"
                decoding="async"
                loading="lazy"
              />
              <div>
                <div className="eyebrow">Next album</div>
                <h3>Red Umbrella Walk{" "}<ArrowUpRightIcon width="20" height="20" /></h3>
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
