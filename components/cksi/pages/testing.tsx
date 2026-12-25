/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon } from "@/components/cksi/icons";
import { PageEffects } from "@/components/cksi/site-effects";

export function TestingPage() {
  return (
    <>
      <section className="wash testing">
        <div className="wrap guide">
          <div>
            <Link className="back" href="/programs"><ArrowLeftIcon />{" "}Testing &amp; support</Link>
            <div className="meta">Genotype testing</div>
            <h1>Find a testing day in your area.</h1>
            <p className="lead">
              Tell CKSI your town and state. Ask about the next date, who can attend and what the visit will cost before you travel.
            </p>
            <div className="actions">
              <Link href="/contact?topic=testing" className="btn">
                <span>Ask about testing</span>
                <ArrowRightIcon />
              </Link>
              <a href="#prompts" className="textlink">
                <span>Plan my questions</span>
                <ArrowDownIcon />
              </a>
            </div>
          </div>
          <img
            className="print print-testing"
            src="/cksi/testing.svg"
            alt="A yellow Lagos bus passing an outreach table under a red umbrella"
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
            <legend className="sr-label">Questions about genotype testing</legend>
            <label>
              <input type="checkbox" value="0" />
              When is the next testing day near me?
            </label>
            <label>
              <input type="checkbox" value="1" />
              Do I need to register, and is there a fee?
            </label>
            <label>
              <input type="checkbox" value="2" />
              What should I bring for myself or my child?
            </label>
            <label>
              <input type="checkbox" value="3" />
              When will I get my result, and who can explain it?
            </label>
          </fieldset>
          <div className="actions">
            <a href="/contact?topic=testing" className="btn collect">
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
          <h2>Before, during and after a test</h2>
          <div>
            <div className="ruled">
              <div>
                <div>
                  <h3>Before you travel</h3>
                  <p>
                    Check the date, venue and fee with CKSI. If you’re bringing a child, ask who can accompany them and what to bring.
                  </p>
                </div>
              </div>
              <div>
                <div>
                  <h3>At the event</h3>
                  <p>
                    Find the CKSI team and ask who can take you through the testing process. Make time for questions before and afterwards.
                  </p>
                </div>
              </div>
              <div>
                <div>
                  <h3>After a test</h3>
                  <p>
                    Ask who will explain your result, when you will hear back and how to arrange a follow-up conversation.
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
      <section className="wrap pad field-feature">
        <figure className="document ">
          <img
            className="photo archive a485"
            src="/cksi/medium-485.jpg"
            alt="A health worker prepares for a screening in Iwaya."
            width="2048"
            height="1638"
            decoding="async"
            loading="eager"
          />
        </figure>
        <div>
          <div className="eyebrow">Iwaya &nbsp; / &nbsp; Community outreach</div>
          <h2>The conversation after a test</h2>
          <p>
            In Iwaya, the team made time for questions before and after screening. Read how counsellors helped people decide what to do next.
          </p>
          <Link
            href="/blog/stories/screening-story"
            className="textlink"
          >
            <span>Read the account</span>
            <ArrowRightIcon />
          </Link>
        </div>
      </section>
      <PageEffects />
    </>
  );
}
