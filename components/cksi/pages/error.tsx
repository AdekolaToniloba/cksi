/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function ErrorPage() {
  return (
    <>
      <section className="wrap pad recovery">
        <img className="print print-letter" src="/cksi/letter.svg" alt="" />
        <div className="meta">Page unavailable</div>
        <h1>
          Something
          {" "}
          <em>went wrong.</em>
        </h1>
        <p className="lead">You can return to the homepage or go straight to the support guides.</p>
        <div className="actions">
          <Link href="/" className="btn">Back to home{" "}<ArrowRightIcon /></Link>
          <Link href="/programs" className="textlink">
            <span>Find support</span>
            <ArrowRightIcon />
          </Link>
          <Link href="/contact" className="textlink">
            <span>Contact us</span>
            <ArrowRightIcon />
          </Link>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
