/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, MapPinIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function LeadershipPage() {
  return (
    <>
      <section className="people-open wrap">
        <div>
          <Link className="back" href="/about"><ArrowLeftIcon />{" "}Our story</Link>
          <h1>
            The people
            {" "}
            <em>behind CKSI.</em>
          </h1>
          <p>
            From a classroom in Yaba to a testing table in Iwaya, meet the people who bring CKSI’s work to families.
          </p>
          <div className="actions">
            <a href="#team" className="textlink">
              <span>Meet our team</span>
              <ArrowDownIcon />
            </a>
            <a href="#board" className="textlink">
              <span>Board of directors</span>
              <ArrowDownIcon />
            </a>
          </div>
        </div>
        {" "}
        <figure>
          <div className="team-window">
            <img
              className="photo archive a732"
              src="/cksi/medium-732.jpg"
              alt="The outreach team at the University of Lagos."
              width="2048"
              height="1639"
              decoding="async"
              loading="eager"
            />
            <svg
              className="scribble"
              viewBox="0 0 190 93"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M2 77C67 79 130 15 97 9C77 5 72 38 87 54C114 81 158 47 186 18" />
              <path d="M136 19l3-12m11 20 12-10m-5 21 13-3" />
            </svg>
          </div>
          <figcaption><MapPinIcon />{" "}The outreach team at the University of Lagos</figcaption>
        </figure>
      </section>
      {" "}
      <section className="team-split wrap pad" id="team">
        <h2>
          Our
          {" "}
          <em>team.</em>
        </h2>
        <div className="staff-list">
          {" "}
          <article>
            <div className="cameo">
              <img
                className="photo archive a478"
                src="/cksi/medium-478.jpg"
                alt="Tofunmi Adekola speaking at the Iwaya outreach"
                width="1638"
                height="2048"
                decoding="async"
                loading="lazy"
              />
            </div>
            <div>
              <div className="eyebrow">Executive Director</div>
              <h3>Tofunmi Adekola</h3>
              <p>
                In a conversation with BO News, CKSI’s co-founder shares why she brings sickle cell education to schools and communities.
              </p>
              <a
                className="textlink"
                href="https://bonewssng.com/tofunmi-adekola-from-crown-to-sickle-cell-advocacy-miss-cosmo-nigeria-embarks-on-a-mission-beyond-beauty/"
                rel="noreferrer"
              >
                <span>Read Tofunmi’s interview</span>
                <ArrowUpRightIcon />
              </a>
            </div>
          </article>
          {" "}
          <article>
            <div className="cameo">
              <span className="lettermark technical" aria-hidden="true">
                TA
                <svg viewBox="0 0 160 160">
                  <g transform="translate(117 32) scale(0.55)">
                    <path
                      d="M0 -22 Q2 -1 17 0 Q1 2 0 21 Q-3 1 -16 0 Q-1 -2 0 -22"
                      fill="#f6ad33"
                      stroke="none"
                      strokeWidth="3"
                    />
                  </g>
                  <g transform="translate(133 48) scale(0.36)">
                    <path
                      d="M0 -22 Q2 -1 17 0 Q1 2 0 21 Q-3 1 -16 0 Q-1 -2 0 -22"
                      fill="#fffcf1"
                      stroke="none"
                      strokeWidth="3"
                    />
                  </g>
                  <path
                    d="M48 109 Q71 103 108 107 M62 116 Q82 110 96 113"
                    fill="none"
                    stroke="#fffcf1"
                    strokeWidth="2"
                  />
                </svg>
              </span>
            </div>
            <div>
              <div className="eyebrow">Technical Support</div>
              <h3>Toniloba Adekola</h3>
              <p>
                Want to help CKSI with photography, design or digital projects? Explore ways to contribute alongside Toniloba.
              </p>
              <Link href="/volunteer" className="textlink">
                <span>Explore volunteer roles</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </article>
          {" "}
        </div>
      </section>
      {" "}
      <section className="directors sky" id="board">
        <div className="wrap pad">
          <div className="board-heading">
            <div className="eyebrow">Our leadership</div>
            <h2>
              Board of
              {" "}
              <em>directors.</em>
            </h2>
          </div>
          {" "}
          <div className="roster">
            <article>
              <div className="cameo ">
                <span className="lettermark " aria-hidden="true">
                  FA
                  <svg viewBox="0 0 160 160">
                    <g transform="translate(117 32) scale(0.55)">
                      <path
                        d="M0 -22 Q2 -1 17 0 Q1 2 0 21 Q-3 1 -16 0 Q-1 -2 0 -22"
                        fill="#f6ad33"
                        stroke="none"
                        strokeWidth="3"
                      />
                    </g>
                    <g transform="translate(133 48) scale(0.36)">
                      <path
                        d="M0 -22 Q2 -1 17 0 Q1 2 0 21 Q-3 1 -16 0 Q-1 -2 0 -22"
                        fill="#fffcf1"
                        stroke="none"
                        strokeWidth="3"
                      />
                    </g>
                    <path
                      d="M48 109 Q71 103 108 107 M62 116 Q82 110 96 113"
                      fill="none"
                      stroke="#fffcf1"
                      strokeWidth="2"
                    />
                  </svg>
                </span>
              </div>
              <div>
                <h3>Dr. Funmi Adekola</h3>
                <p>Board Chairman</p>
              </div>
            </article>
            <article>
              <div className="cameo deji-ogunniyi">
                <img src="/cksi/deji-ogunniyi.webp" alt="Mr. Deji Ogunniyi" loading="lazy" />
              </div>
              <div>
                <h3>Mr. Deji Ogunniyi</h3>
                <p>Vice Chairman</p>
              </div>
            </article>
            <article>
              <div className="cameo femi-ogunniyi">
                <img src="/cksi/femi-ogunniyi.webp" alt="Mr. Femi Ogunniyi" loading="lazy" />
              </div>
              <div>
                <h3>Mr. Femi Ogunniyi</h3>
                <p>Board Member</p>
              </div>
            </article>
            <article>
              <div className="cameo adesola-adekola">
                <img src="/cksi/adesola-adekola.webp" alt="Mr. Adesola Adekola" loading="lazy" />
              </div>
              <div>
                <h3>Mr. Adesola Adekola</h3>
                <p>Board Member</p>
              </div>
            </article>
            <article>
              <div className="cameo yvvone-ezurike">
                <img src="/cksi/yvvone-ezurike.webp" alt="Mrs. Yvvone Ezurike" loading="lazy" />
              </div>
              <div>
                <h3>Mrs. Yvvone Ezurike</h3>
                <p>Board Member</p>
              </div>
            </article>
            <article>
              <div className="cameo omotosho-s">
                <img src="/cksi/omotosho-s.webp" alt="Dr. Omotosho S." loading="lazy" />
              </div>
              <div>
                <h3>Dr. Omotosho S.</h3>
                <p>Board Member</p>
              </div>
            </article>
          </div>
        </div>
      </section>
      {" "}
      <section className="wrap pad outreach-join">
        <div>
          <img className="print print-testing" src="/cksi/testing.svg" alt="" />
        </div>
        <div>
          <h2>
            Bring CKSI to
            {" "}
            <em>your community.</em>
          </h2>
          <p>
            Can your school or organisation host a testing day? Tell our team where you are and who you’d like to reach.
          </p>
          <div className="actions">
            <Link href="/partnerships" className="btn">
              <span>Host an outreach</span>
              <ArrowRightIcon />
            </Link>
            <Link href="/contact" className="textlink">
              <span>Talk to CKSI</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
