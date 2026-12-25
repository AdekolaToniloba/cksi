/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowRightIcon, PlusIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function WorkPage() {
  return (
    <>
      {" "}
      <div className="wrap wide pad">
        <h1>
          Where care
          {" "}
          <em>begins.</em>
        </h1>
        <p className="lead">
          A question in a classroom can lead to a test, a conversation with a counsellor or a family finding support.
        </p>
      </div>
      {" "}
      <section className="wrap worktable">
        <figure id="work-photo">
          <img
            className="photo archive a784"
            src="/cksi/medium-784.jpg"
            alt="A question from the audience at the University of Lagos."
            width="2048"
            height="1641"
            decoding="async"
            loading="eager"
          />
          <figcaption>A question from the floor at the University of Lagos</figcaption>
        </figure>
        {" "}
        <div>
          <details data-caption="A question from the floor at the University of Lagos" open>
            <summary>Community education<PlusIcon /></summary>
            <div>
              <img
                className="photo archive a784"
                src="/cksi/medium-784.jpg"
                alt="A question from the audience at the University of Lagos."
                width="2048"
                height="1641"
                decoding="async"
                loading="lazy"
              />
              <p>
                Our team brings questions about sickle cell into schools and neighbourhoods, creating space to discuss stigma and ask about testing.
              </p>
              <Link href="/partnerships" className="textlink">
                <span>Host an outreach</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </details>
          <details data-caption="Testing day, University of Lagos">
            <summary>Genotype testing<PlusIcon /></summary>
            <div>
              <img
                className="photo archive a767"
                src="/cksi/medium-767.jpg"
                alt="A member of the testing team at the University of Lagos."
                width="2048"
                height="1639"
                decoding="async"
                loading="lazy"
              />
              <p>
                At community events, residents can ask questions about testing and find out who can explain their results.
              </p>
              <Link href="/programs/genotype-testing" className="textlink">
                <span>Ask about testing</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </details>
          <details data-caption="An audience member in Iwaya">
            <summary>Family support<PlusIcon /></summary>
            <div>
              <img
                className="photo archive a481"
                src="/cksi/medium-481.jpg"
                alt="Applause from the audience under the tent."
                width="1639"
                height="2048"
                decoding="async"
                loading="lazy"
              />
              <p>
                Education sessions and peer groups give families a place to share experiences and ask what help is available.
              </p>
              <Link href="/programs/family-support" className="textlink">
                <span>Find family support</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </details>
          <details data-caption="The Red Umbrella Walk, Lagos">
            <summary>Advocacy<PlusIcon /></summary>
            <div>
              <img
                className="photo archive a235"
                src="/cksi/medium-235.jpg"
                alt="A campaign sign rises above the umbrellas."
                width="1862"
                height="1490"
                decoding="async"
                loading="lazy"
              />
              <p>
                CKSI joins fellow advocates in the Red Umbrella Walk to stand alongside people living with sickle cell.
              </p>
              <Link href="/gallery/albums/walk" className="textlink">
                <span>See the walk</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </details>
        </div>
      </section>
      {" "}
      <section className="evidence">
        <div className="wrap">
          <div>
            <div className="eyebrow">Iwaya, Lagos &nbsp; / &nbsp; March 2025</div>
            <strong>
              80
              <span>+</span>
            </strong>
            <p>people screened in Iwaya</p>
          </div>
          <div>
            <h2>
              What happens
              {" "}
              <em>after a test?</em>
            </h2>
            <p>
              In Iwaya, people could sit down with a counsellor before and after screening. Those who needed further care left with a referral to the General Hospital.
            </p>
            <Link
              href="/blog/stories/screening-story"
              className="textlink"
            >
              <span>Read the outreach account</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
      <section className="wrap pad field-feature">
        <figure className="document ">
          <img
            className="photo archive a727"
            src="/cksi/medium-727.jpg"
            alt="The camera operator follows the conversation."
            width="2048"
            height="1366"
            decoding="async"
            loading="lazy"
          />
        </figure>
        <div>
          <div className="eyebrow">Red Campus Tour</div>
          <h2>
            On campus
            {" "}
            <em>in Lagos.</em>
          </h2>
          <p>Step inside a classroom, a radio studio and a campus awareness session.</p>
          <Link href="/programs/campus-tour" className="textlink">
            <span>Explore the campus tour</span>
            <ArrowRightIcon />
          </Link>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
