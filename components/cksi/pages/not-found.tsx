/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function NotFoundPage() {
  return (
    <>
      <section className="wrap pad recovery">
        <img className="print print-umbrella" src="/cksi/umbrella.svg" alt="" />
        <div className="meta">404</div>
        <h1>
          We can’t find
          {" "}
          <em>that page.</em>
        </h1>
        <p className="lead">Check the link or use one of these routes to find what you need.</p>
        <div className="actions">
          <Link href="/" className="btn">
            <span>Back to home</span>
            <ArrowRightIcon />
          </Link>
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
