/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function FamiliesStoryPage() {
  return (
    <>
      <article className="article">
        <div className="wrap copyhead">
          <Link className="back" href="/blog"><ArrowLeftIcon />{" "}All stories</Link>
          <h1>
            Back in
            {" "}
            <em>class.</em>
          </h1>
          <div className="meta">CKSI · Family support · 1 December 2025</div>
          <img
            className="print print-families"
            src="/cksi/families.svg"
            alt="A red school bag, a paper plane and a stack of schoolbooks."
          />
        </div>
        <div className="reading">
          <p className="lead">
            For one five-year-old in Lagos, living with sickle cell meant missing school again and again. Then his parents met the CKSI team.
          </p>
          <h2>Finding help in Lagos</h2>
          <p>
            CKSI connected the family with a specialist and provided a small grant for medication. Their son was able to return to class. His parents went on to advocate for other families in their community.
          </p>
          <h2>Room for parents</h2>
          <p>
            A support group gives parents and carers a chance to talk with people who recognise those everyday pressures. A counselling conversation offers a private setting for the questions a family would rather ask one to one.
          </p>
          <h2>Learning together</h2>
          <p>
            CKSI’s education sessions bring these conversations into the wider community. Teachers, neighbours and friends can ask questions and challenge the stigma that too often follows a diagnosis.
          </p>
          <div className="actions">
            <Link href="/programs/family-support" className="btn">
              <span>Find family support</span>
              <ArrowRightIcon />
            </Link>
            <Link href="/programs/genetic-counseling" className="textlink">
              <span>Find counselling</span>
              <ArrowRightIcon />
            </Link>
          </div>
          <aside className="article-reference">
            <p>We’ve left out the family’s names to protect their privacy.</p>
            <a
              className="textlink"
              href="https://cksi.org/blog/building-stronger-families-our-fight-against-sickle-cell"
              rel="noreferrer"
            >
              <span>Original CKSI family story</span>
              <ArrowUpRightIcon />
            </a>
          </aside>
        </div>
      </article>
      {" "}
      <section className="paperband">
        <Link
          className="wrap read-on"
          href="/blog/stories/screening-story"
        >
          <div>
            <div className="eyebrow">Read next</div>
            <h2>After a genotype test{" "}<ArrowUpRightIcon /></h2>
          </div>
          <p>What screening and follow-up looked like in Iwaya.</p>
        </Link>
      </section>
      <PageEffects />
    </>
  );
}
