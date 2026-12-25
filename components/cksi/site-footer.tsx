/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { InstagramIcon } from "@/components/cksi/icons";

export function SiteFooter() {
  return (
    <>
      <div className="closing">
        <footer className="wrap">
          <div className="end">
            <div>
              <Link className="brand" href="/" aria-label="CKSI home">
                <img src="/cksi/0.webp" alt="" />
                CKSI
              </Link>
              <p>
                Couples &amp; Kids Social Initiative
                <br />
                Lagos, Nigeria
              </p>
              <a href="https://www.instagram.com/cksi.ngo/"><InstagramIcon />{" "}cksi.ngo</a>
            </div>
            {" "}
            <div>
              <strong>About CKSI</strong>
              <Link href="/about">Our story</Link>
              <Link href="/about/leadership">Our people</Link>
              <Link href="/work">Our work</Link>
              <Link href="/work/places">Where we work</Link>
              <Link href="/press">In the press</Link>
            </div>
            <div>
              <strong>Get support</strong>
              <Link href="/programs">Testing &amp; support</Link>
              <Link href="/programs/genotype-testing">Genotype testing</Link>
              <Link href="/programs/genetic-counseling">Counselling</Link>
              <Link href="/programs/family-support">Family support</Link>
              <Link href="/about/faq">FAQs</Link>
              <Link href="/contact">Contact</Link>
            </div>
            <div>
              <strong>Join us</strong>
              <Link href="/volunteer">Volunteer</Link>
              <Link href="/partnerships">Partner with us</Link>
              <Link href="/donate">Donate</Link>
              <Link href="/blog">Stories</Link>
              <Link href="/programs/campus-tour">Red Campus Tour</Link>
              <Link href="/gallery">Photo gallery</Link>
            </div>
          </div>
          {" "}
          <div className="legal row">
            <span>© 2026 Couples &amp; Kids Social Initiative</span>
            <Link href="/directory">All pages</Link>
            <a href="#top">Back to top</a>
          </div>
        </footer>
      </div>
    </>
  );
}
