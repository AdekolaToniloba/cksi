/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function ScreeningStoryPage() {
  return (
    <>
      <article className="article">
        <div className="wrap copyhead">
          <Link className="back" href="/blog"><ArrowLeftIcon />{" "}All stories</Link>
          <h1>
            What happens after
            {" "}
            <em>a genotype test?</em>
          </h1>
          <div className="meta">CKSI · Iwaya, Lagos · 1 December 2025</div>
        </div>
        <figure className="document wrap cover">
          <img
            className="photo archive a472"
            src="/cksi/medium-472.jpg"
            alt="A health worker and a visitor at the screening table."
            width="2048"
            height="1638"
            decoding="async"
            loading="eager"
          />
          <figcaption>
            Iwaya, May 2025. These photographs are from a later outreach than the March event described here.
          </figcaption>
        </figure>
        <div className="reading">
          <p className="lead">
            In March 2025, more than 80 Iwaya residents came for screening. They could talk with a counsellor both before and after their test.
          </p>
          <h2>Before the test</h2>
          <p>
            For families who live far from specialist services, getting to a testing centre can be a challenge. In Iwaya, CKSI brought a medical team into the community. Residents could ask about the process and talk with a counsellor before deciding to take part.
          </p>
          <h2>Time for questions</h2>
          <p>
            Once testing was complete, counsellors spoke with participants about their results. For someone thinking about a family, or speaking to a partner, that meant a chance to ask questions privately.
          </p>
          <figure>
            <img
              className="photo archive a477"
              src="/cksi/medium-477.jpg"
              alt="A participant shows the blue card asking about genotype."
              width="1638"
              height="2048"
              decoding="async"
              loading="lazy"
            />
            <figcaption>A participant holds a blue awareness card at the May outreach.</figcaption>
          </figure>
          <h2>The next appointment</h2>
          <p>The team referred residents who needed further testing or specialist attention to the General Hospital.</p>
          <div className="actions">
            <Link href="/programs/genotype-testing" className="btn">
              <span>Ask about a test</span>
              <ArrowRightIcon />
            </Link>
            <Link href="/gallery/albums/iwaya" className="textlink">
              <span>View the May album</span>
              <ArrowRightIcon />
            </Link>
          </div>
          <aside className="article-reference">
            <a
              className="textlink"
              href="https://cksi.org/blog/bridging-the-gap-cksi-brings-critical-genetic-testing-to-iwaya-community"
              rel="noreferrer"
            >
              <span>Original CKSI outreach account</span>
              <ArrowUpRightIcon />
            </a>
          </aside>
        </div>
      </article>
      {" "}
      <section className="paperband">
        <Link className="wrap read-on" href="/blog/stories/families-story">
          <div>
            <div className="eyebrow">Read next</div>
            <h2>Back in class{" "}<ArrowUpRightIcon /></h2>
          </div>
          <p>One family found help with the cost of medication.</p>
        </Link>
      </section>
      <PageEffects />
    </>
  );
}
