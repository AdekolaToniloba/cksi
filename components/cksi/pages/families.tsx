/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function FamiliesPage() {
  return (
    <>
      <section className="wash families">
        <div className="wrap guide">
          <div>
            <Link className="back" href="/programs"><ArrowLeftIcon />{" "}Testing &amp; support</Link>
            <div className="meta">Family support</div>
            <h1>When sickle cell affects the whole family.</h1>
            <p className="lead">
              A missed week of school. A question from a relative. Sometimes it helps to speak with another parent who has been there. Ask CKSI about groups and family education.
            </p>
            <div className="actions">
              <Link href="/contact?topic=families" className="btn">
                <span>Ask about family support</span>
                <ArrowRightIcon />
              </Link>
              <a href="#prompts" className="textlink">
                <span>Plan my questions</span>
                <ArrowDownIcon />
              </a>
            </div>
          </div>
          <img
            className="print print-families"
            src="/cksi/families.svg"
            alt="A red school bag, a stack of books and a paper plane"
          />
        </div>
      </section>
      {" "}
      <section className="wrap pad paper-list" id="prompts">
        <div>
          <h2>
            What would you
            {" "}
            <em>like to ask?</em>
          </h2>
          <p>Choose any questions you’d like to take to CKSI. You can edit them in the contact form.</p>
        </div>
        {" "}
        <div>
          <fieldset className="prompts">
            <legend className="sr-label">Questions about family support</legend>
            <label>
              <input type="checkbox" value="0" />
              Is there a group for parents or carers near me?
            </label>
            <label>
              <input type="checkbox" value="1" />
              Can someone help me talk to my child’s school?
            </label>
            <label>
              <input type="checkbox" value="2" />
              Are there sessions our whole family could attend?
            </label>
            <label>
              <input type="checkbox" value="3" />
              Can I talk with someone privately first?
            </label>
          </fieldset>
          <div className="actions">
            <a href="/contact?topic=families" className="btn collect">
              <span>Open contact form</span>
              <ArrowRightIcon />
            </a>
            <span className="tally" aria-live="polite">No questions selected</span>
          </div>
        </div>
      </section>
      {" "}
      <section className="pad quiet steps">
        <div className="wrap duo">
          <h2>Help at home and at school</h2>
          <div>
            <div className="ruled">
              <div>
                <div>
                  <h3>Meet other families</h3>
                  <p>
                    Ask about meeting other parents or carers. You might want to hear how they juggle clinic appointments and school days.
                  </p>
                </div>
              </div>
              <div>
                <div>
                  <h3>Learn together</h3>
                  <p>
                    Ask about educational sessions that address misconceptions about sickle cell and the stigma families may encounter.
                  </p>
                </div>
              </div>
              <div>
                <div>
                  <h3>Support at school</h3>
                  <p>
                    A teacher or school leader can get in touch to discuss awareness sessions and community outreach.
                  </p>
                </div>
              </div>
            </div>
            <Link href="/about/faq" className="textlink">
              <span>More questions</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
      {" "}
      <section className="family-line wrap pad">
        <img className="print print-families" src="/cksi/families.svg" alt="" />
        <div>
          <div className="eyebrow">Family story &nbsp; / &nbsp; Lagos</div>
          <h2>
            Back in
            {" "}
            <em>class.</em>
          </h2>
        </div>
        <div>
          <p>
            A five-year-old kept missing school. His parents needed help finding a specialist and paying for medicine.
          </p>
          <Link href="/blog/stories/families-story" className="textlink">
            <span>Read the family story</span>
            <ArrowRightIcon />
          </Link>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
