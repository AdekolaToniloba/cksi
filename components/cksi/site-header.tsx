/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon, BookOpenIcon, ChevronDownIcon, HandHeartIcon, HandshakeIcon, HeartIcon, ImagesIcon, MapPinIcon, MenuIcon, NewspaperIcon, SproutIcon, UsersIcon, XIcon } from "@/components/cksi/icons";
import "./site.css";

export function SiteHeader() {
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header>
        <div className="wrap row">
          {" "}
          <Link className="brand" href="/" aria-label="CKSI home">
            <img src="/cksi/0.webp" alt="" />
            CKSI
          </Link>
          {" "}
          <nav id="navigation" aria-label="Main navigation">
            {" "}
            <details>
              {" "}
              <summary>Get support{" "}<ChevronDownIcon /></summary>
              {" "}
              <div className="pop">
                {" "}
                <div className="routes">
                  {" "}
                  <Link className="route" href="/programs/genotype-testing">
                    <img className="print print-testing" src="/cksi/testing.svg" alt="" />
                    <span>
                      <b>Genotype testing</b>
                      <small>Plan for a local testing day.</small>
                    </span>
                    <ArrowRightIcon />
                  </Link>
                  {" "}
                  <Link className="route" href="/programs/genetic-counseling">
                    <img className="print print-counselling" src="/cksi/counselling.svg" alt="" />
                    <span>
                      <b>Understand your results</b>
                      <small>Prepare for a counselling session.</small>
                    </span>
                    <ArrowRightIcon />
                  </Link>
                  {" "}
                  <Link className="route" href="/programs/family-support">
                    <img className="print print-families" src="/cksi/families.svg" alt="" />
                    <span>
                      <b>Family support</b>
                      <small>Ask about groups and school support.</small>
                    </span>
                    <ArrowRightIcon />
                  </Link>
                  {" "}
                </div>
                {" "}
                <Link className="highlight" href="/about/faq">
                  {" "}
                  <figure>
                    <span>
                      <img
                        className="photo archive a359"
                        src="/cksi/medium-359.jpg"
                        alt=""
                        width="2048"
                        height="1365"
                        decoding="async"
                        loading="lazy"
                      />
                    </span>
                  </figure>
                  {" "}
                  <span className="headline">
                    <span>
                      Questions
                      {" "}
                      <i>families ask</i>
                    </span>
                    <ArrowUpRightIcon />
                  </span>
                  {" "}
                </Link>
                {" "}
              </div>
              {" "}
            </details>
            {" "}
            <details>
              {" "}
              <summary>Our work{" "}<ChevronDownIcon /></summary>
              {" "}
              <div className="pop">
                {" "}
                <div className="routes">
                  {" "}
                  <Link className="route" href="/work">
                    <BookOpenIcon />
                    <span>
                      <b>What we do</b>
                      <small>From community talks to testing.</small>
                    </span>
                    <ArrowRightIcon />
                  </Link>
                  {" "}
                  <Link className="route" href="/work/places">
                    <MapPinIcon />
                    <span>
                      <b>Where we work</b>
                      <small>See the communities CKSI has visited.</small>
                    </span>
                    <ArrowRightIcon />
                  </Link>
                  {" "}
                  <Link className="route" href="/gallery">
                    <ImagesIcon />
                    <span>
                      <b>Event gallery</b>
                      <small>Browse photos from our outreach days.</small>
                    </span>
                    <ArrowRightIcon />
                  </Link>
                  {" "}
                </div>
                {" "}
                <Link className="highlight nav-walk" href="/gallery/albums/walk">
                  {" "}
                  <figure>
                    <span>
                      <img
                        className="photo archive a221"
                        src="/cksi/medium-221.jpg"
                        alt=""
                        width="1942"
                        height="1554"
                        decoding="async"
                        loading="lazy"
                      />
                    </span>
                  </figure>
                  {" "}
                  <span className="headline">
                    <span>
                      Under the
                      {" "}
                      <i>red umbrella</i>
                    </span>
                    <ArrowUpRightIcon />
                  </span>
                  {" "}
                </Link>
                {" "}
              </div>
              {" "}
            </details>
            {" "}
            <Link className="navlink" href="/blog">Stories</Link>
            {" "}
            <details>
              {" "}
              <summary>About us{" "}<ChevronDownIcon /></summary>
              {" "}
              <div className="pop">
                {" "}
                <div className="routes">
                  {" "}
                  <Link className="route" href="/about">
                    <SproutIcon />
                    <span>
                      <b>Our story</b>
                      <small>How CKSI began and what guides us.</small>
                    </span>
                    <ArrowRightIcon />
                  </Link>
                  {" "}
                  <Link className="route" href="/about/leadership">
                    <UsersIcon />
                    <span>
                      <b>Our people</b>
                      <small>Meet the team and board.</small>
                    </span>
                    <ArrowRightIcon />
                  </Link>
                  {" "}
                  <Link className="route" href="/press">
                    <NewspaperIcon />
                    <span>
                      <b>In the press</b>
                      <small>Read reporting from Lagos.</small>
                    </span>
                    <ArrowRightIcon />
                  </Link>
                  {" "}
                </div>
                {" "}
                <Link className="highlight nav-press" href="/about">
                  {" "}
                  <figure>
                    <span>
                      <img
                        className="photo archive a225"
                        src="/cksi/medium-225.jpg"
                        alt=""
                        width="1464"
                        height="1830"
                        decoding="async"
                        loading="lazy"
                      />
                    </span>
                  </figure>
                  {" "}
                  <span className="headline">
                    <span>
                      How CKSI
                      {" "}
                      <i>began</i>
                    </span>
                    <ArrowUpRightIcon />
                  </span>
                  {" "}
                </Link>
                {" "}
              </div>
              {" "}
            </details>
            {" "}
            <details>
              {" "}
              <summary>Get involved{" "}<ChevronDownIcon /></summary>
              {" "}
              <div className="pop">
                {" "}
                <div className="routes">
                  {" "}
                  <Link className="route" href="/volunteer">
                    <HandHeartIcon />
                    <span>
                      <b>Volunteer</b>
                      <small>Help on site or from home.</small>
                    </span>
                    <ArrowRightIcon />
                  </Link>
                  {" "}
                  <Link className="route" href="/partnerships">
                    <HandshakeIcon />
                    <span>
                      <b>Partner with us</b>
                      <small>Host a school or community visit.</small>
                    </span>
                    <ArrowRightIcon />
                  </Link>
                  {" "}
                  <Link className="route" href="/donate">
                    <HeartIcon />
                    <span>
                      <b>Make a donation</b>
                      <small>Help fund testing and family support.</small>
                    </span>
                    <ArrowRightIcon />
                  </Link>
                  {" "}
                </div>
                {" "}
                <Link className="highlight nav-team" href="/programs/campus-tour">
                  {" "}
                  <figure>
                    <span>
                      <img
                        className="photo archive a343"
                        src="/cksi/medium-343.jpg"
                        alt=""
                        width="2048"
                        height="1639"
                        decoding="async"
                        loading="lazy"
                      />
                    </span>
                  </figure>
                  {" "}
                  <span className="headline">
                    <span>
                      The Red
                      {" "}
                      <i>Campus Tour</i>
                    </span>
                    <ArrowUpRightIcon />
                  </span>
                  {" "}
                </Link>
                {" "}
              </div>
              {" "}
            </details>
            {" "}
            <Link className="navlink" href="/contact">Contact</Link>
            {" "}
          </nav>
          {" "}
          <Link className="btn donate" href="/donate"><HeartIcon />{" "}Donate</Link>
          {" "}
          <button
            type="button"
            className="menu circle"
            aria-label="Open menu"
            aria-expanded="false"
            aria-controls="navigation"
          >
            <MenuIcon />
            {" "}
            <XIcon />
          </button>
          {" "}
        </div>
      </header>
    </>
  );
}
