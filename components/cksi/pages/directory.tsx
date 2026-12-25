/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowDownIcon, ArrowUpRightIcon } from "@/components/cksi/icons";
import { CookieSettingsButton } from "@/components/cookies/cookie-settings-button";
import { LegacySlot } from "@/components/cksi/legacy-slot";
import { PageEffects } from "@/components/cksi/site-effects";
import { NewsletterSignupForm } from "@/components/newsletter-signup-form";

export const DIRECTORY_LEAD =
  "Every page on the CKSI site. Please note that the forms are live and send what you enter to CKSI. Only the donation demo is simulated.";

export function DirectoryPage() {
  return (
    <>
      <div className="wrap pad contents">
        <div className="eyebrow">Site map &nbsp; / &nbsp; CKSI</div>
        <h1>
          All
          {" "}
          <em>pages.</em>
        </h1>
        <p className="lead">
          {DIRECTORY_LEAD}
        </p>
        <div className="quick">
          <a href="#part-0" className="textlink">
            <span>Start here</span>
            <ArrowDownIcon />
          </a>
          <a href="#part-1" className="textlink">
            <span>Inside CKSI</span>
            <ArrowDownIcon />
          </a>
          <a href="#part-2" className="textlink">
            <span>Stories &amp; pictures</span>
            <ArrowDownIcon />
          </a>
          <a href="#part-3" className="textlink">
            <span>Taking part</span>
            <ArrowDownIcon />
          </a>
          <a href="#part-4" className="textlink">
            <span>Recovery screens</span>
            <ArrowDownIcon />
          </a>
          <a href="#part-5" className="textlink">
            <span>Settings &amp; updates</span>
            <ArrowDownIcon />
          </a>
        </div>
        <section id="part-0">
          <div>
            <img
              className="photo archive a386"
              src="/cksi/medium-386.jpg"
              alt="A student smiles above a Know Your Genotype sign."
              width="2048"
              height="1638"
              decoding="async"
              loading="eager"
            />
            <h2>Start here</h2>
          </div>
          <div>
            <Link href="/" className="contents-link">
              <span>Sickle cell support in Nigeria</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/programs" className="contents-link">
              <span>Testing and support</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/programs/genotype-testing" className="contents-link">
              <span>Genotype testing</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/programs/genetic-counseling" className="contents-link">
              <span>Understanding your results</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/programs/family-support" className="contents-link">
              <span>Support for families</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/about/faq" className="contents-link">
              <span>Frequently asked questions</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/contact" className="contents-link">
              <span>Contact CKSI</span>
              <ArrowUpRightIcon />
            </Link>
          </div>
        </section>
        <section id="part-1">
          <div>
            <img
              className="photo archive a274"
              src="/cksi/medium-274.jpg"
              alt="Guests meet in front of the campus tour banner."
              width="2048"
              height="1463"
              decoding="async"
              loading="lazy"
            />
            <h2>Inside CKSI</h2>
          </div>
          <div>
            <Link href="/about" className="contents-link">
              <span>Our story</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/about/leadership" className="contents-link">
              <span>Our people</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/work" className="contents-link">
              <span>Our work</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/work/places" className="contents-link">
              <span>Where we work</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/press" className="contents-link">
              <span>In the press</span>
              <ArrowUpRightIcon />
            </Link>
          </div>
        </section>
        <section id="part-2">
          <div>
            <img
              className="photo archive a226"
              src="/cksi/medium-226.jpg"
              alt="A wave between two red umbrellas."
              width="1925"
              height="1540"
              decoding="async"
              loading="lazy"
            />
            <h2>Stories &amp; pictures</h2>
          </div>
          <div>
            <Link href="/blog" className="contents-link">
              <span>Stories</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/programs/campus-tour" className="contents-link">
              <span>Red Campus Tour</span>
              <ArrowUpRightIcon />
            </Link>
            <Link
              href="/blog/stories/screening-story"
              className="contents-link"
            >
              <span>What happens after a genotype test?</span>
              <ArrowUpRightIcon />
            </Link>
            <Link
              href="/blog/stories/families-story"
              className="contents-link"
            >
              <span>Back in class</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/gallery" className="contents-link">
              <span>Event gallery</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/gallery/albums/igando" className="contents-link">
              <span>A sign in Igando</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/gallery/albums/lasu" className="contents-link">
              <span>On air at LASU</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/gallery/albums/yaba" className="contents-link">
              <span>A classroom in Yaba</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/gallery/albums/unilag" className="contents-link">
              <span>Testing day at UNILAG</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/gallery/albums/iwaya" className="contents-link">
              <span>A day in Iwaya</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/gallery/albums/walk" className="contents-link">
              <span>Red Umbrella Walk</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/gallery/albums/quiz" className="contents-link">
              <span>The school quiz and debate</span>
              <ArrowUpRightIcon />
            </Link>
          </div>
        </section>
        <section id="part-3">
          <div>
            <img
              className="photo archive a702"
              src="/cksi/medium-702.jpg"
              alt="A handshake at the front of the classroom."
              width="2048"
              height="1366"
              decoding="async"
              loading="lazy"
            />
            <h2>Taking part</h2>
          </div>
          <div>
            <Link href="/volunteer" className="contents-link">
              <span>Volunteer</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/partnerships" className="contents-link">
              <span>Partner with CKSI</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/donate" className="contents-link">
              <span>Donate</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/donate/demo" className="contents-link">
              <span>Review your gift</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/donate/success" className="contents-link">
              <span>Donation status</span>
              <ArrowUpRightIcon />
            </Link>
          </div>
        </section>
        <section id="part-4">
          <div>
            <img
              className="photo archive a197"
              src="/cksi/medium-197.jpg"
              alt="A walker checks her phone in the shade."
              width="2048"
              height="1639"
              decoding="async"
              loading="lazy"
            />
            <h2>Recovery screens</h2>
          </div>
          <div>
            <Link href="/missing-cksi-page" className="contents-link">
              <span>Page not found</span>
              <ArrowUpRightIcon />
            </Link>
            <Link href="/directory/error" className="contents-link">
              <span>Page error</span>
              <ArrowUpRightIcon />
            </Link>
          </div>
        </section>
        <section id="part-5" aria-labelledby="settings-title">
          <div>
            <h2 id="settings-title">Settings &amp; updates</h2>
          </div>
          <div>
            <CookieSettingsButton className="contents-link" />
            <details style={{ borderTop: "1px solid var(--line)" }}>
              <summary className="contents-link">
                <span>Newsletter signup</span>
                <ArrowDownIcon />
              </summary>
              {/* The form was styled for the dark footer; "!" utilities outrank the site.css button reset. */}
              <div
                className="[&_button]:!bg-[#c32433] [&_button]:!px-6 [&_button]:!text-white [&_input]:min-w-0"
                style={{ maxWidth: 480, padding: "6px 0 18px" }}
              >
                <LegacySlot>
                  <NewsletterSignupForm />
                </LegacySlot>
              </div>
            </details>
          </div>
        </section>
      </div>
      <PageEffects />
    </>
  );
}
