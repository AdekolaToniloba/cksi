/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function PlacesPage() {
  return (
    <>
      <section className="wrap pad locations">
        <div className="shelf">
          <Link className="back" href="/work"><ArrowLeftIcon />{" "}Our work</Link>
          <h1>
            In and around
            {" "}
            <em>Lagos.</em>
          </h1>
          <p className="lead">
            Explore places we’ve visited. These are past events. Contact us for the next testing date before you travel.
          </p>
          <Link href="/contact?topic=testing" className="btn">
            <span>Ask about dates</span>
            <ArrowRightIcon />
          </Link>
        </div>
        <div>
          <Link className="location" href="/gallery/albums/iwaya">
            <img
              className="photo archive a435"
              src="/cksi/medium-435.jpg"
              alt="Outreach organisers beside the CKSI banner."
              width="1920"
              height="1080"
              decoding="async"
              loading="eager"
            />
            <div>
              <div className="eyebrow">Iwaya, Lagos · 25 May 2025</div>
              <h2>A day in Iwaya</h2>
              <span>See the visit{" "}<ArrowRightIcon /></span>
            </div>
          </Link>
          <Link className="location" href="/gallery/albums/unilag">
            <img
              className="photo archive a762"
              src="/cksi/medium-762.jpg"
              alt="Rows of visitors waiting under the canopy."
              width="2048"
              height="1638"
              decoding="async"
              loading="lazy"
            />
            <div>
              <div className="eyebrow">University of Lagos</div>
              <h2>Testing day at UNILAG</h2>
              <span>See the visit{" "}<ArrowRightIcon /></span>
            </div>
          </Link>
          <Link className="location" href="/gallery/albums/igando">
            <img
              className="photo archive a339"
              src="/cksi/medium-339.jpg"
              alt="The hosts and visitors stand together at the front of the room."
              width="2048"
              height="1152"
              decoding="async"
              loading="lazy"
            />
            <div>
              <div className="eyebrow">Red Campus Tour · Igando</div>
              <h2>A sign in Igando</h2>
              <span>See the visit{" "}<ArrowRightIcon /></span>
            </div>
          </Link>
          <Link className="location" href="/gallery/albums/yaba">
            <img
              className="photo archive a722"
              src="/cksi/medium-722.jpg"
              alt="From the back row, the full length of the classroom."
              width="2048"
              height="1366"
              decoding="async"
              loading="lazy"
            />
            <div>
              <div className="eyebrow">Red Campus Tour · Yaba</div>
              <h2>A classroom in Yaba</h2>
              <span>See the visit{" "}<ArrowRightIcon /></span>
            </div>
          </Link>
          <Link className="location" href="/gallery/albums/lasu">
            <img
              className="photo archive a289"
              src="/cksi/medium-289.jpg"
              alt="A view from the front of the lecture theatre."
              width="2048"
              height="1365"
              decoding="async"
              loading="lazy"
            />
            <div>
              <div className="eyebrow">Red Campus Tour · Lagos State University</div>
              <h2>On air at LASU</h2>
              <span>See the visit{" "}<ArrowRightIcon /></span>
            </div>
          </Link>
          <Link className="location" href="/gallery/albums/walk">
            <img
              className="photo archive a199"
              src="/cksi/medium-199.jpg"
              alt="A group kneels in front of the coalition banner."
              width="2048"
              height="1638"
              decoding="async"
              loading="lazy"
            />
            <div>
              <div className="eyebrow">Lagos · 22 June 2024</div>
              <h2>Red Umbrella Walk</h2>
              <span>See the visit{" "}<ArrowRightIcon /></span>
            </div>
          </Link>
        </div>
      </section>
      <section className="join mural">
        <div className="neighbourhood">
          <img className="print print-testing" src="/cksi/testing.svg" alt="" />
        </div>
        <div className="wrap">
          <h2>
            Bring a testing day
            {" "}
            <em>to your community.</em>
          </h2>
          <p>Help organise a local event, welcome families or introduce CKSI to your school.</p>
          <div className="actions">
            <Link href="/volunteer" className="btn">
              <span>Volunteer with CKSI</span>
              <ArrowRightIcon />
            </Link>
            <Link href="/partnerships" className="textlink">
              <span>Host an outreach</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
