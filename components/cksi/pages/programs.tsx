/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function ProgramsPage() {
  return (
    <>
      <section className="wrap pad paths-title">
        <div className="eyebrow">Testing &amp; support</div>
        <h1>
          What would help
          {" "}
          <em>today?</em>
        </h1>
        <p className="lead">
          Open a guide and choose the questions you want to ask CKSI. Leave medical records and test results out of the contact form.
        </p>
      </section>
      <section className="wrap paths-new">
        <Link href="/programs/genotype-testing">
          <img className="print print-testing" src="/cksi/testing.svg" alt="" />
          <div className="eyebrow">Genotype testing</div>
          <h2>Where can I get a test?{" "}<ArrowUpRightIcon /></h2>
          <p>Ask about a community testing day near you.</p>
        </Link>
        <Link href="/programs/genetic-counseling">
          <img className="print print-counselling" src="/cksi/counselling.svg" alt="" />
          <div className="eyebrow">Counselling</div>
          <h2>Who can explain my results?{" "}<ArrowUpRightIcon /></h2>
          <p>Talk through your questions with a counsellor.</p>
        </Link>
        <Link href="/programs/family-support">
          <img className="print print-families" src="/cksi/families.svg" alt="" />
          <div className="eyebrow">Family support</div>
          <h2>How can we get support?{" "}<ArrowUpRightIcon /></h2>
          <p>Find a group or ask about family education.</p>
        </Link>
      </section>
      <section className="join">
        <div className="wrap">
          <h2>Not sure where to begin?</h2>
          <p>Browse common questions or send the team a general enquiry.</p>
          <div className="actions">
            <Link href="/about/faq" className="btn">
              <span>Questions families ask</span>
              <ArrowRightIcon />
            </Link>
            <Link href="/contact" className="textlink">
              <span>Contact CKSI</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
