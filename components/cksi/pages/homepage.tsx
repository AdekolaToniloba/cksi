/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, MapPinIcon, PauseIcon, PlayIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function HomePage() {
  return (
    <>
      <section className="intro" aria-labelledby="title">
        <div className="wrap hero">
          {" "}
          <div className="pitch">
            <h1 id="title">
              <span>Sickle cell support,</span>
              <em>closer to home.</em>
            </h1>
            {" "}
            <p>
              CKSI helps families in Nigeria find genotype testing, understand their results and get support for life with sickle cell.
            </p>
            {" "}
            <div className="actions">
              <Link href="/programs/genotype-testing" className="btn">
                <span>Ask about testing</span>
                <ArrowRightIcon />
              </Link>
              <Link href="/programs/genetic-counseling" className="textlink">
                <span>Talk through a result</span>
                <ArrowUpRightIcon />
              </Link>
            </div>
            {" "}
          </div>
          {" "}
          <figure className="art" aria-label="CKSI in the community" aria-roledescription="carousel">
            {" "}
            <div className="portrait">
              {" "}
              <svg className="thread" viewBox="0 0 780 630" preserveAspectRatio="none" aria-hidden="true">
                <path
                  pathLength="1"
                  d="M134 490 C105 595 16 597 33 537 C46 488 106 508 72 446 C14 337 74 34 357 24 C572 16 744 244 657 402 C627 456 580 456 610 421 C657 370 667 481 743 492 Q794 500 840 471"
                />
              </svg>
              {" "}
              <div className="crop">
                <img
                  data-caption="Iwaya outreach, Lagos"
                  data-route="/gallery/albums/iwaya"
                  fetchPriority="high"
                  className="slide-478 active"
                  src="/cksi/medium-478.jpg"
                  alt="A speaker with a microphone and a Sickle Cell Fighter sign in Iwaya."
                  width="1638"
                  height="2048"
                  decoding="async"
                  loading="eager"
                />
                <img
                  data-caption="Red Campus Tour, Igando"
                  data-route="/gallery/albums/igando"
                  aria-hidden="true"
                  className="slide-381"
                  src="/cksi/medium-381.jpg"
                  alt="A student points to the words “Know your genotype”."
                  width="2048"
                  height="1638"
                  decoding="async"
                  loading="eager"
                />
                <img
                  data-caption="Red Umbrella Walk, Lagos"
                  data-route="/gallery/albums/walk"
                  aria-hidden="true"
                  className="slide-214"
                  src="/cksi/medium-214.jpg"
                  alt="Two walkers smile and raise their hands under a shared umbrella."
                  width="2048"
                  height="1638"
                  decoding="async"
                  loading="eager"
                />
                <img
                  data-caption="Testing day, UNILAG"
                  data-route="/gallery/albums/unilag"
                  aria-hidden="true"
                  className="slide-748"
                  src="/cksi/medium-748.jpg"
                  alt="A smiling member of the outreach team on campus."
                  width="1639"
                  height="2048"
                  decoding="async"
                  loading="eager"
                />
              </div>
              {" "}
              <Link
                href="/gallery/albums/walk"
                className="seal"
                aria-label="Explore the Red Umbrella Walk in Lagos"
              >
                <svg viewBox="0 0 150 150" aria-hidden="true">
                  <defs>
                    <path id="badge-a" d="M19 75a56 56 0 0 1 112 0" />
                    <path id="badge-b" d="M12 75a63 63 0 0 0 126 0" />
                  </defs>
                  <circle cx="75" cy="75" r="72" stroke="currentColor" strokeWidth="1.4" fill="none" />
                  <text textAnchor="middle">
                    <textPath href="#badge-a" startOffset="50%">{"RED UMBRELLA"}</textPath>
                  </text>
                  <text textAnchor="middle">
                    <textPath href="#badge-b" startOffset="50%">{"WALK • LAGOS"}</textPath>
                  </text>
                  <g fill="currentColor">
                    <circle cx="15" cy="75" r="2.5" />
                    <circle cx="135" cy="75" r="2.5" />
                  </g>
                  <g
                    transform="translate(75 67) scale(.36) rotate(4)"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M0 -17 V105 c0 32 -43 31 -43 1" fill="none" stroke="#153e4b" strokeWidth="7" />
                    <path d="M0 93v12 c0 32 -43 31 -43 1" fill="none" stroke="#ca2436" strokeWidth="10" />
                    <path
                      d="M-122 4 Q-112 -68 0 -76 Q95 -74 122 4 Q94 -13 67 4 Q39 -11 0 4 Q-40 -10 -69 4 Q-94 -12 -122 4"
                      fill="#ca2436"
                      stroke="none"
                      strokeWidth="3"
                    />
                    <path
                      d="M-69 4 Q-62 -62 0 -76 Q-8 -42 0 4 Q-40 -10 -69 4 M67 4 Q55 -65 0 -76 Q96 -73 122 4 Q94 -13 67 4"
                      fill="#a70f2a"
                      stroke="none"
                      strokeWidth="3"
                    />
                    <path
                      d="M-68 2 Q-62 -63 0 -76 Q54 -61 67 2 M0 -76 Q-6 -43 0 3"
                      fill="none"
                      stroke="#f68870"
                      strokeWidth="2"
                    />
                    <path d="M0 -76v-7" fill="none" stroke="#153e4b" strokeWidth="5" />
                    <g transform="translate(-114 66)">
                      <g transform="translate(0 0) scale(0.84)">
                        <path
                          d="M0 -22 Q2 -1 17 0 Q1 2 0 21 Q-3 1 -16 0 Q-1 -2 0 -22"
                          fill="#5b9eaf"
                          stroke="none"
                          strokeWidth="3"
                        />
                      </g>
                      <g transform="translate(27 24) scale(0.48)">
                        <path
                          d="M0 -22 Q2 -1 17 0 Q1 2 0 21 Q-3 1 -16 0 Q-1 -2 0 -22"
                          fill="#f6ad33"
                          stroke="none"
                          strokeWidth="3"
                        />
                      </g>
                    </g>
                    <g transform="translate(94 -58) scale(0.85)">
                      <path
                        d="M0 -22 Q2 -1 17 0 Q1 2 0 21 Q-3 1 -16 0 Q-1 -2 0 -22"
                        fill="#f6ad33"
                        stroke="none"
                        strokeWidth="3"
                      />
                    </g>
                    <g transform="translate(106 80) scale(0.56)">
                      <path
                        d="M0 -22 Q2 -1 17 0 Q1 2 0 21 Q-3 1 -16 0 Q-1 -2 0 -22"
                        fill="#ca2436"
                        stroke="none"
                        strokeWidth="3"
                      />
                    </g>
                  </g>
                </svg>
              </Link>
              {" "}
              <svg className="rays" aria-hidden="true" viewBox="0 0 100 100">
                <path
                  d="M18 47Q24 30 27 12 M39 61Q56 45 76 30 M53 82Q74 80 89 83"
                  fill="none"
                  strokeLinecap="round"
                  strokeWidth="6"
                />
              </svg>
              {" "}
            </div>
            {" "}
            <figcaption className="caption">
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- site-effects updates this href in the DOM, so it must stay a native link. */}
              <a id="album" href="/gallery/albums/iwaya">
                <MapPinIcon />
                <span aria-live="polite" aria-atomic="true">Community outreach, Iwaya</span>
              </a>
              {" "}
              <button type="button" data-cycle="on" className="circle cycle" aria-label="Pause slideshow">
                <PauseIcon />
                <PlayIcon />
              </button>
              <button type="button" className="circle" aria-label="Previous photograph" data-step="-1">
                <ArrowLeftIcon />
              </button>
              {" "}
              <button type="button" className="circle" aria-label="Next photograph" data-step="1">
                <ArrowRightIcon />
              </button>
            </figcaption>
            {" "}
          </figure>
        </div>
      </section>
      <div className="sky assistance">
        <section className="wrap start pad" id="support">
          <div className="start-head">
            <h2>
              How can
              {" "}
              <em>we help?</em>
            </h2>
            <Link href="/about/faq" className="textlink">
              <span>All questions</span>
              <ArrowRightIcon />
            </Link>
          </div>
          <div className="start-list">
            <Link href="/programs/genotype-testing">
              <img className="print print-testing" src="/cksi/testing.svg" alt="" />
              <div>
                <h3>Where can I get a test?</h3>
                <p>Find out what to ask before a testing day.</p>
              </div>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/programs/genetic-counseling">
              <img className="print print-counselling" src="/cksi/counselling.svg" alt="" />
              <div>
                <h3>Who can explain my results?</h3>
                <p>Prepare for a conversation with a counsellor.</p>
              </div>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/programs/family-support">
              <img className="print print-families" src="/cksi/families.svg" alt="" />
              <div>
                <h3>How can my family get support?</h3>
                <p>Ask about parent groups and help at school.</p>
              </div>
              <ArrowUpRightIcon />
            </Link>
          </div>
        </section>
      </div>
      <section className="wrap pad field-feature">
        <figure className="document ">
          <img
            className="photo archive a721"
            src="/cksi/medium-721.jpg"
            alt="A student stands to speak between the wooden desks."
            width="2048"
            height="1366"
            decoding="async"
            loading="lazy"
          />
        </figure>
        <div>
          <div className="eyebrow">Red Campus Tour &nbsp; / &nbsp; Lagos</div>
          <h2>
            A question from
            {" "}
            <em>the floor.</em>
          </h2>
          <p>
            A student stands to speak in Yaba. A guest takes a seat at LASU Radio. Follow the conversation about sickle cell across three campuses in Lagos.
          </p>
          <Link href="/programs/campus-tour" className="textlink">
            <span>Explore the campus tour</span>
            <ArrowRightIcon />
          </Link>
        </div>
      </section>
      <section className="evidence">
        <div className="wrap">
          <div>
            <div className="eyebrow">Iwaya, Lagos &nbsp; / &nbsp; March 2025</div>
            <strong>
              80
              <span>+</span>
            </strong>
            <p>people screened in Iwaya</p>
          </div>
          <div>
            <h2>
              What happens
              {" "}
              <em>after a test?</em>
            </h2>
            <p>
              In Iwaya, people could sit down with a counsellor before and after screening. Those who needed further care left with a referral to the General Hospital.
            </p>
            <Link
              href="/blog/stories/screening-story"
              className="textlink"
            >
              <span>Read the outreach account</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
      <section className="pull wrap">
        <blockquote>“The recipients were very eager to learn.”</blockquote>
        <div>
          <div className="eyebrow">Tofunmi Adekola</div>
          <p>CKSI co-founder, on the response in Iwaya</p>
          <a
            className="textlink"
            href="https://bonewssng.com/couples-kids-initiative-offers-free-genetic-testing-counseling-to-combat-sickle-cell-disorder/"
            rel="noreferrer"
          >
            <span>Read the BO News report</span>
            <ArrowUpRightIcon />
          </a>
        </div>
      </section>
      <section className="campaign">
        <div className="wrap halves">
          <div>
            <div className="eyebrow">Red Umbrella Walk &nbsp; / &nbsp; Lagos</div>
            <h2>
              Under the
              {" "}
              <em>red umbrella.</em>
            </h2>
            <p>
              On 22 June 2024, CKSI joined other sickle cell advocates in the streets of Lagos. Their signs said it simply. “Stop the stigma.”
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
              className="photo archive a190"
              src="/cksi/medium-190.jpg"
              alt="A walker carries a Sickle Cell Fighter sign beside a yellow bus."
              width="2048"
              height="1639"
              decoding="async"
              loading="lazy"
            />
          </Link>
        </div>
      </section>
      <section className="press wrap" id="press" aria-label="Press coverage">
        {" "}
        <div className="on-air">
          <h2>In the press</h2>
          <img className="print print-radio" src="/cksi/radio.svg" alt="" />
        </div>
        {" "}
        <div>
          {" "}
          <a href="https://thescopermedia.com/young-voices-big-mission-lagos-enlists-students-in-battle-against-sickle-cell-disorder-the-scoper-media/">
            <span>The Scoper</span>
            <strong>Lagos students take the lead on sickle cell awareness</strong>
            <ArrowUpRightIcon />
          </a>
          {" "}
          <a href="https://bonewssng.com/tofunmi-adekola-from-crown-to-sickle-cell-advocacy-miss-cosmo-nigeria-embarks-on-a-mission-beyond-beauty/">
            <span>BO News</span>
            <strong>Tofunmi Adekola on life as an advocate and Miss Cosmo Nigeria</strong>
            <ArrowUpRightIcon />
          </a>
          {" "}
          <a href="https://bonewssng.com/couples-kids-initiative-offers-free-genetic-testing-counseling-to-combat-sickle-cell-disorder/">
            <span>BO News</span>
            <strong>Free testing and counselling for young women in Iwaya</strong>
            <ArrowUpRightIcon />
          </a>
          {" "}
        </div>
        {" "}
      </section>
      {" "}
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
