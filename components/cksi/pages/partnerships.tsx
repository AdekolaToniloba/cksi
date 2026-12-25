/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownIcon, ArrowDownRightIcon, ArrowRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function PartnershipsPage({ formSlot }: { formSlot?: ReactNode }) {
  return (
    <>
      <section className="wrap inhero partner-hero">
        <div>
          <h1>
            Bring CKSI to
            {" "}
            <em>your community.</em>
          </h1>
          <p className="lead">
            You know where people gather and what they’ve been asking. Let’s plan a school conversation, a community testing day or a way to support one.
          </p>
          <div className="actions">
            <a href="#form" className="btn">
              <span>Propose a partnership</span>
              <ArrowRightIcon />
            </a>
            <a href="#options" className="textlink">
              <span>Ways to partner</span>
              <ArrowDownIcon />
            </a>
          </div>
        </div>
        <figure className="arch">
          <img
            className="photo archive a686"
            src="/cksi/medium-686.jpg"
            alt="The hosts welcome the visiting team."
            width="2048"
            height="1366"
            decoding="async"
            loading="eager"
          />
        </figure>
      </section>
      {" "}
      <div id="options">
        <section className="pad sky">
          <div className="wrap duo">
            <h2>
              Ways to
              {" "}
              <em>work together.</em>
            </h2>
            <div>
              <div className="ruled">
                <a href="#form" data-choice="school" aria-label={"Choose Schools & universities"}>
                  <div>
                    <h3>Schools &amp; universities</h3>
                    <p>Host an awareness session or discuss a campus testing day.</p>
                  </div>
                  <ArrowDownRightIcon />
                </a>
                <a href="#form" data-choice="community" aria-label="Choose Community organisations">
                  <div>
                    <h3>Community organisations</h3>
                    <p>Introduce the team to local organisers and help identify an accessible venue.</p>
                  </div>
                  <ArrowDownRightIcon />
                </a>
                <a href="#form" data-choice="corporate" aria-label={"Choose Companies & funders"}>
                  <div>
                    <h3>Companies &amp; funders</h3>
                    <p>Discuss financial backing, staff participation or support for outreach logistics.</p>
                  </div>
                  <ArrowDownRightIcon />
                </a>
                <a href="#form" data-choice="health" aria-label="Choose Healthcare partners">
                  <div>
                    <h3>Healthcare partners</h3>
                    <p>Explore collaboration on education, screening and referrals.</p>
                  </div>
                  <ArrowDownRightIcon />
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
      {" "}
      <section className="pad">
        <div className="wrap invitation">
          <img
            className="photo archive a755"
            src="/cksi/medium-755.jpg"
            alt="Team members set out supplies beneath the canopy."
            width="2048"
            height="1638"
            decoding="async"
            loading="lazy"
          />
          <div>
            <h2>
              A testing day
              {" "}
              <em>on campus.</em>
            </h2>
            <p>
              At the University of Lagos, CKSI combined open discussion with free genotype testing. See what the day looked like from the audience and at the testing table.
            </p>
            <div className="actions">
              <Link href="/gallery/albums/unilag" className="textlink">
                <span>See the campus album</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>
        </div>
      </section>
      {" "}
      <div className="sky">
        <section className="wrap pad form-spread">
          <div>
            <h2>
              What do you
              {" "}
              <em>have in mind?</em>
            </h2>
            <p className="lead">
              Start with the neighbourhood, the size of your group and possible dates. If you have a venue, tell us about access and whether there’s a quiet place to talk.
            </p>
            <Link href="/contact" className="textlink">
              <span>Ask us a question</span>
              <ArrowRightIcon />
            </Link>
            <img className="print print-letter" src="/cksi/letter.svg" alt="" />
          </div>
          <div className="sheet" id="form">
            <div className="choice-copy" aria-live="polite" hidden />
            <h2>Your details</h2>
            {formSlot}
          </div>
        </section>
      </div>
      <PageEffects />
    </>
  );
}
