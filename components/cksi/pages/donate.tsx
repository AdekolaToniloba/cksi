/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon, ArrowUpIcon, MapPinIcon, PlusIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function DonatePage({ formSlot }: { formSlot?: ReactNode }) {
  return (
    <>
      <div className="gifts">
        <section className="wrap gift-hero">
          <div className="gift-intro">
            {" "}
            <div className="eyebrow">Donate to CKSI</div>
            <h1>
              Bring care
              {" "}
              <em>closer to home.</em>
            </h1>
            <p>
              Your gift helps families find a genotype test, talk through the result with a counsellor and get support at home.
            </p>
            {" "}
            <figure>
              <div className="gift-image">
                <img
                  className="photo archive a395"
                  src="/cksi/medium-395.jpg"
                  alt="An organiser stands beside the testing supplies in Igando."
                  width="2048"
                  height="1638"
                  decoding="async"
                  loading="eager"
                />
                <svg
                  className="heart-stamp"
                  viewBox="0 0 128 128"
                  aria-hidden="true"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="64" cy="64" r="63" fill="#fffcf1" />
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    fill="none"
                    stroke="#ca2436"
                    strokeWidth="1.5"
                    strokeDasharray="3 5"
                  />
                  <g transform="rotate(-10 64 64)">
                    <path
                      d="M65 95C24 69 23 45 41 39Q56 35 64 50Q83 23 97 48Q106 66 65 95"
                      fill="#ca2436"
                      stroke="none"
                      strokeWidth="3"
                    />
                    <path d="M48 47q-8 2-6 12" fill="none" stroke="#fffcf1" strokeWidth="3" />
                  </g>
                  <g transform="translate(95 31) scale(0.53)">
                    <path
                      d="M0 -22 Q2 -1 17 0 Q1 2 0 21 Q-3 1 -16 0 Q-1 -2 0 -22"
                      fill="#153e4b"
                      stroke="none"
                      strokeWidth="3"
                    />
                  </g>
                  <g transform="translate(33 81) scale(0.55)">
                    <path
                      d="M0 -22 Q2 -1 17 0 Q1 2 0 21 Q-3 1 -16 0 Q-1 -2 0 -22"
                      fill="#f6ad33"
                      stroke="none"
                      strokeWidth="3"
                    />
                  </g>
                  <g transform="translate(87 95) scale(0.45)">
                    <path
                      d="M0 -22 Q2 -1 17 0 Q1 2 0 21 Q-3 1 -16 0 Q-1 -2 0 -22"
                      fill="#5b9eaf"
                      stroke="none"
                      strokeWidth="3"
                    />
                  </g>
                </svg>
              </div>
              <figcaption><MapPinIcon />{" "}The outreach table in Igando, Lagos</figcaption>
            </figure>
          </div>
          {" "}
          <div className="sheet gift">
            <h2>Choose your gift</h2>
            {formSlot}
          </div>
        </section>
      </div>
      {" "}
      <section className="support-gift sky">
        <div className="wrap pad">
          <div>
            <div className="eyebrow">Where your gift goes</div>
            <h2>
              What goes into
              {" "}
              <em>a testing day?</em>
            </h2>
            <Link
              href="/blog/stories/screening-story"
              className="textlink"
            >
              <span>Read about testing in Iwaya</span>
              <ArrowRightIcon />
            </Link>
          </div>
          <div className="gift-path">
            <article>
              <img className="print print-testing" src="/cksi/testing.svg" alt="" />
              <div>
                <h3>Getting there</h3>
                <p>CKSI works with local hosts to find a venue, invite families and bring testing supplies.</p>
              </div>
            </article>
            <article>
              <img className="print print-counselling" src="/cksi/counselling.svg" alt="" />
              <div>
                <h3>Time to talk</h3>
                <p>A counsellor makes time for questions before the test and explains the result afterwards.</p>
              </div>
            </article>
            <article>
              <img className="print print-families" src="/cksi/families.svg" alt="" />
              <div>
                <h3>Support at home</h3>
                <p>Families can ask about parent groups, school support and where to go for further care.</p>
              </div>
            </article>
          </div>
        </div>
      </section>
      {" "}
      <section className="pad giving-questions">
        <div className="wrap duo">
          <div>
            <h2>
              About
              {" "}
              <em>giving.</em>
            </h2>
            <Link href="/contact?topic=donation" className="textlink">
              <span>Ask about giving</span>
              <ArrowRightIcon />
            </Link>
          </div>
          <div>
            <div className="qa">
              <details open>
                <summary>Which currencies can I use?{" "}<PlusIcon /></summary>
                <div>
                  <p>
                    Choose Nigerian naira or US dollars for a card gift. Direct bank transfers are in naira only.
                  </p>
                </div>
              </details>
              <details>
                <summary>Where are the bank details?{" "}<PlusIcon /></summary>
                <div>
                  <p>
                    Choose Bank transfer above to see CKSI’s account name, bank and number. They are shown only once they have been confirmed; until then, contact us and we’ll share them.
                  </p>
                  <button className="textlink" data-show-bank="" type="button">
                    <span>Show transfer details</span>
                    <ArrowUpIcon />
                  </button>
                </div>
              </details>
              <details>
                <summary>How will I know a transfer arrived?{" "}<PlusIcon /></summary>
                <div>
                  <p>
                    After you transfer, choose “I’ve made a transfer” and send a transfer notice. CKSI matches it against its bank statement, which can take a few working days. If you have questions, contact CKSI before making another gift.
                  </p>
                </div>
              </details>
              <details>
                <summary>Can I help in another way?{" "}<PlusIcon /></summary>
                <div>
                  <p>Help welcome families, bring a testing day to your school or volunteer behind the scenes.</p>
                  <Link href="/volunteer" className="textlink">
                    <span>Explore volunteer roles</span>
                    <ArrowRightIcon />
                  </Link>
                </div>
              </details>
            </div>
          </div>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
