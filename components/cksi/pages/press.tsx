/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function PressPage() {
  return (
    <>
      <section className="wrap inhero presscover">
        <div>
          <div className="eyebrow">Press &amp; media</div>
          <h1>
            CKSI
            {" "}
            <em>in the news.</em>
          </h1>
          <p className="lead">
            In an interview with BO News, co-founder Tofunmi Adekola discusses community testing and the Red Umbrella Walk.
          </p>
          <a
            href="https://bonewssng.com/tofunmi-adekola-from-crown-to-sickle-cell-advocacy-miss-cosmo-nigeria-embarks-on-a-mission-beyond-beauty/"
            className="textlink"
          >
            <span>Read the BO News interview</span>
            <ArrowUpRightIcon />
          </a>
        </div>
        <figure className="document ">
          <img
            className="photo archive a260"
            src="/cksi/medium-260.jpg"
            alt="A camera records the interview at LASU Radio."
            width="2048"
            height="1463"
            decoding="async"
            loading="eager"
          />
          <figcaption>On air at LASU Radio during the Red Campus Tour.</figcaption>
        </figure>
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
      <div className="sky">
        <section className="press wrap" id="press" aria-label="Press coverage">
          {" "}
          <h2>Reporting from Lagos</h2>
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
      </div>
      <section className="pad">
        <div className="wrap invitation">
          <img className="print print-radio" src="/cksi/radio.svg" alt="" />
          <div>
            <h2>
              Have a
              {" "}
              <em>press enquiry?</em>
            </h2>
            <p>Include your publication, the subject of your story, who you’d like to interview and your deadline.</p>
            <div className="actions">
              <Link href="/contact?topic=press" className="btn">
                <span>Contact the team</span>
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
