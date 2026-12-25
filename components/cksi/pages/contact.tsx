/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon, ArrowUpRightIcon, InstagramIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function ContactPage({ formSlot }: { formSlot?: ReactNode }) {
  return (
    <>
      <section className="wrap pad form-spread">
        <div>
          <h1>
            Talk to
            {" "}
            <em>CKSI.</em>
          </h1>
          <p className="lead">
            Start with a question. If you’re looking for a testing day, add your town and state so the team knows where to look.
          </p>
          {" "}
          <div className="contact-links">
            <Link href="/about/faq" className="textlink">
              <span>Read common questions</span>
              <ArrowRightIcon />
            </Link>
            <Link href="/work/places" className="textlink">
              <span>See where we work</span>
              <ArrowRightIcon />
            </Link>
            <a className="textlink" href="https://www.instagram.com/cksi.ngo/">
              <InstagramIcon />
              <span>Follow @cksi.ngo</span>
              <ArrowUpRightIcon />
            </a>
          </div>
          {" "}
          <figure>
            <img className="print print-letter" src="/cksi/letter.svg" alt="" />
          </figure>
        </div>
        {" "}
        <div className="sheet" id="form">
          <h2>How can we help?</h2>
          {formSlot}
        </div>
      </section>
      <PageEffects />
    </>
  );
}
