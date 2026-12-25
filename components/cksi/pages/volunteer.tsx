/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownIcon, ArrowDownRightIcon, ArrowRightIcon, ArrowUpRightIcon, MapPinIcon, PlusIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function VolunteerPage({ formSlot }: { formSlot?: ReactNode }) {
  return (
    <>
      <section className="wrap volunteer pad">
        <h1>
          Give your time.
          {" "}
          <em>Join the team.</em>
        </h1>
        <p className="lead">
          Before the first family arrives, someone has made a poster, set out chairs and checked the way in. Where would you like to help?
        </p>
        <div className="actions">
          <a href="#form" className="btn">
            <span>Volunteer with CKSI</span>
            <ArrowRightIcon />
          </a>
          <a href="#roles" className="textlink">
            <span>Explore roles</span>
            <ArrowDownIcon />
          </a>
        </div>
        <figure className="volunteer-wide">
          <Link href="/gallery/albums/yaba" aria-label="Visit the Yaba photo story">
            <img
              className="photo archive a709"
              src="/cksi/archive-709.jpg"
              alt="Students, staff and CKSI visitors together at the College of Health Technology, Yaba."
              width="2048"
              height="1366"
              decoding="async"
              loading="eager"
            />
          </Link>
          <figcaption>
            <MapPinIcon width="20" height="20" />
            <span>Students, staff and CKSI visitors at the College of Health Technology, Yaba</span>
            <Link href="/gallery/albums/yaba" className="textlink">
              <span>See the day</span>
              <ArrowUpRightIcon width="20" height="20" />
            </Link>
          </figcaption>
        </figure>
      </section>
      {" "}
      <div id="roles">
        <section className="pad sky">
          <div className="wrap duo">
            <div className="role-intro">
              <h2>
                Where could
                {" "}
                <em>you help?</em>
              </h2>
              <figure>
                <img
                  className="photo archive a690"
                  src="/cksi/medium-690.jpg"
                  alt="Four visitors walk together through the courtyard."
                  width="2048"
                  height="1366"
                  decoding="async"
                  loading="lazy"
                />
                <figcaption>Outside the classroom between sessions in Yaba.</figcaption>
              </figure>
            </div>
            <div>
              <div className="ruled">
                <a href="#form" data-choice="welcome" aria-label="Volunteer in Event support">
                  <div>
                    <h3>Event support</h3>
                    <p>Welcome people, help with directions and keep an outreach day running smoothly.</p>
                  </div>
                  <ArrowDownRightIcon />
                </a>
                <a href="#form" data-choice="education" aria-label="Volunteer in Community education">
                  <div>
                    <h3>Community education</h3>
                    <p>Work with educators to prepare handouts and make space for questions during school visits.</p>
                  </div>
                  <ArrowDownRightIcon />
                </a>
                <a href="#form" data-choice="digital" aria-label={"Volunteer in Creative & digital"}>
                  <div>
                    <h3>Creative &amp; digital</h3>
                    <p>
                      Turn event details into a clear poster, write photo captions or share approved stories from home.
                    </p>
                  </div>
                  <ArrowDownRightIcon />
                </a>
                <a href="#form" data-choice="clinical" aria-label="Volunteer in Clinical support">
                  <div>
                    <h3>Clinical support</h3>
                    <p>Tell the team about your professional qualifications and experience in healthcare.</p>
                  </div>
                  <ArrowDownRightIcon />
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
      {" "}
      <section className="wrap pad form-spread">
        <div>
          <h2>
            Tell us about
            {" "}
            <em>yourself.</em>
          </h2>
          <p className="lead">
            Tell us when you’re free and where you can help. One afternoon at a testing day or a regular hour from home are both useful starting points.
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
      {" "}
      <section className="pad sky">
        <div className="wrap duo">
          <h2>
            Before
            {" "}
            <em>you apply.</em>
          </h2>
          <div>
            <div className="qa">
              <details open>
                <summary>Do I need previous experience?{" "}<PlusIcon /></summary>
                <div>
                  <p>Many roles are open to new volunteers. Clinical roles require relevant qualifications.</p>
                </div>
              </details>
              <details>
                <summary>Can I volunteer remotely?{" "}<PlusIcon /></summary>
                <div>
                  <p>
                    Some design, writing and administrative tasks can be done remotely. Choose Creative &amp; digital and mention your time zone.
                  </p>
                </div>
              </details>
              <details>
                <summary>What if I’m under 18?{" "}<PlusIcon /></summary>
                <div>
                  <p>Ask CKSI about youth programmes and guardian consent before applying.</p>
                  <Link href="/contact?topic=volunteer" className="textlink">
                    <span>Ask about youth volunteering</span>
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
