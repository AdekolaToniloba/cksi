/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function CampusPage() {
  return (
    <>
      <section className="wrap tour-top">
        <div>
          <Link className="back" href="/work"><ArrowLeftIcon />{" "}Our work</Link>
          <h1>
            Red Campus
            {" "}
            <em>Tour</em>
          </h1>
        </div>
        <p>One question travels from classroom to radio studio. What do you want to know about your genotype?</p>
      </section>
      <div className="wrap tour-strip">
        <img
          className="photo archive a729"
          src="/cksi/medium-729.jpg"
          alt="A participant listens in the light from the windows."
          width="2048"
          height="1366"
          decoding="async"
          loading="eager"
        />
        <img
          className="photo archive a345"
          src="/cksi/medium-345.jpg"
          alt="Two students pause by the railings in Igando."
          width="2048"
          height="1638"
          decoding="async"
          loading="lazy"
        />
        <img
          className="photo archive a280"
          src="/cksi/medium-280.jpg"
          alt="A Know Your Genotype sign rises above the seats."
          width="2048"
          height="1639"
          decoding="async"
          loading="lazy"
        />
      </div>
      <section className="clip wrap pad">
        <div>
          <video
            controls
            playsInline
            muted
            preload="metadata"
            poster="/cksi/placards.jpg"
            src="/cksi/placards.mp4"
            aria-label="Campaign placards at the Yaba campus"
            aria-describedby="film-desc"
          />
        </div>
        <div>
          <div className="eyebrow">Yaba &nbsp; / &nbsp; 5 seconds, silent</div>
          <h2>
            At the
            {" "}
            <em>classroom door.</em>
          </h2>
          <p id="film-desc">
            One student lifts a sign about breaking barriers and steps aside. The next holds up a blue card asking, “Do you know your genotype?”
          </p>
          <Link href="/gallery/albums/yaba" className="textlink">
            <span>See the Yaba photographs</span>
            <ArrowRightIcon />
          </Link>
        </div>
      </section>
      <section className="paperband pad">
        <div className="wrap campus-stops">
          <div className="eyebrow">Three stops in Lagos</div>
          <h2>
            Follow the
            {" "}
            <em>conversation.</em>
          </h2>
          <div className="album-covers">
            <Link className="album-ref" href="/gallery/albums/yaba">
              <img
                className="photo archive a713"
                src="/cksi/medium-713.jpg"
                alt="A speaker shows the classroom a printed handout."
                width="2048"
                height="1366"
                decoding="async"
                loading="lazy"
              />
              <div>
                <div className="eyebrow">Red Campus Tour · Yaba</div>
                <h3>A classroom in Yaba{" "}<ArrowUpRightIcon /></h3>
              </div>
            </Link>
            <Link className="album-ref" href="/gallery/albums/igando">
              <img
                className="photo archive a357"
                src="/cksi/medium-357.jpg"
                alt="At the front of the room, a speaker holds up a handout."
                width="2048"
                height="1463"
                decoding="async"
                loading="lazy"
              />
              <div>
                <div className="eyebrow">Red Campus Tour · Igando</div>
                <h3>A sign in Igando{" "}<ArrowUpRightIcon /></h3>
              </div>
            </Link>
            <Link className="album-ref" href="/gallery/albums/lasu">
              <img
                className="photo archive a269"
                src="/cksi/medium-269.jpg"
                alt="The team holds up placards from the front of the lecture theatre."
                width="2048"
                height="1365"
                decoding="async"
                loading="lazy"
              />
              <div>
                <div className="eyebrow">Red Campus Tour · Lagos State University</div>
                <h3>On air at LASU{" "}<ArrowUpRightIcon /></h3>
              </div>
            </Link>
          </div>
        </div>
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
