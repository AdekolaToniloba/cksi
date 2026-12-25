/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function AboutPage() {
  return (
    <>
      {" "}
      <section className="wrap about-cover">
        <h1>
          Why CKSI
          {" "}
          <em>began.</em>
        </h1>
        <p className="lead">When you learn your genotype, who can help you understand what it means for your family?</p>
        {" "}
        <div className="spread">
          <figure>
            <img
              className="photo archive a186"
              src="/cksi/medium-186.jpg"
              alt="An advocate speaks into a microphone beside a yellow wall."
              width="2048"
              height="1638"
              decoding="async"
              loading="eager"
            />
          </figure>
          <figure>
            <img
              className="photo archive a179"
              src="/cksi/medium-179.jpg"
              alt="The coalition gathers behind its banner in Lagos."
              width="2048"
              height="1638"
              decoding="async"
              loading="lazy"
            />
          </figure>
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
        </div>
      </section>
      {" "}
      <section className="pad ">
        <div className="wrap duo">
          <h2>Since 2010, in Nigeria</h2>
          <div>
            <div className="prose">
              <p>
                Couples &amp; Kids Social Initiative began in Nigeria to help people understand sickle cell and find support for treatment and care.
              </p>
              <p>
                Our work takes us to schools, community gatherings and the streets of Lagos. At a testing day, that can mean sitting beside someone after a result. At the Red Umbrella Walk, it means standing alongside other advocates to challenge stigma.
              </p>
              <Link href="/about/leadership" className="textlink">
                <span>Meet the people behind CKSI</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
        </div>
      </section>
      {" "}
      <section className="sky pad">
        <div className="wrap">
          <h2>Our work through the years</h2>
          <div className="timeline">
            <div>
              <b>2010</b>
              <h3>A beginning in advocacy</h3>
              <p>
                CKSI registered in Nigeria and began raising awareness, supporting hospitals and organising genotype tests in rural and urban communities.
              </p>
            </div>
            <div>
              <b>2020</b>
              <h3>Taking the conversation outside</h3>
              <p>
                CKSI marked World Sickle Cell Day and expanded its work with people living with sickle cell and their families.
              </p>
            </div>
            <div>
              <b>2021–22</b>
              <h3>Space for questions</h3>
              <p>
                Youth programmes and genetic counselling gave young people a place to ask about their results and discuss family decisions.
              </p>
            </div>
            <div>
              <b>2023–25</b>
              <h3>More ways to reach people</h3>
              <p>
                The team strengthened relationships with healthcare providers and brought outreach stories and support information online.
              </p>
            </div>
          </div>
        </div>
      </section>
      {" "}
      <section className="pad">
        <div className="wrap invitation">
          <img
            className="photo archive a187"
            src="/cksi/medium-187.jpg"
            alt="A voice from the open window of a passing car."
            width="2048"
            height="1638"
            decoding="async"
            loading="lazy"
          />
          <div>
            <h2>
              Speaking up
              {" "}
              <em>together.</em>
            </h2>
            <p>
              In an interview with BO News, executive director Tofunmi Adekola talks about taking sickle cell advocacy from local outreach to a wider audience.
            </p>
            <div className="actions">
              <a
                href="https://bonewssng.com/tofunmi-adekola-from-crown-to-sickle-cell-advocacy-miss-cosmo-nigeria-embarks-on-a-mission-beyond-beauty/"
                className="textlink"
              >
                <span>Read the BO News interview</span>
                <ArrowUpRightIcon />
              </a>
              <Link href="/press" className="textlink">
                <span>More coverage</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
